const TOPIC_RULES = [
  {
    kicker: 'GROWTH & BUSINESS',
    accent: 'blue',
    keywords: ['revenue', 'sales', 'growth', 'target', 'expansion', 'market', 'order', 'amc', 'contract', 'client', 'booking', 'branch', 'business'],
  },
  {
    kicker: 'OPERATIONS & SERVICE',
    accent: 'teal',
    keywords: ['installation', 'maintenance', 'service', 'field', 'technician', 'dispatch', 'project', 'elevator', 'lift', 'delivery', 'site', 'ops', 'operations'],
  },
  {
    kicker: 'PEOPLE & CULTURE',
    accent: 'violet',
    keywords: ['employee', 'hiring', 'training', 'welfare', 'bonus', 'appraisal', 'promotion', 'culture', 'hr', 'team', 'onboarding', 'learning', 'benefit', 'salary', 'policy'],
  },
  {
    kicker: 'SAFETY & QUALITY',
    accent: 'emerald',
    keywords: ['safety', 'quality', 'zero incident', 'audit', 'compliance', 'iso', 'ppe', 'helmet', 'inspection', 'standard'],
  },
  {
    kicker: 'INNOVATION & TECH',
    accent: 'indigo',
    keywords: ['app', 'hrms', 'crm', 'digital', 'automation', 'ai', 'iot', 'innovation', 'software', 'dashboard', 'portal', 'idea', 'technology'],
  },
  {
    kicker: 'RECOGNITION & WINS',
    accent: 'amber',
    keywords: ['congrats', 'congratulation', 'award', 'appreciate', 'kudos', 'achieved', 'milestone', 'proud', 'shoutout', 'best', 'star', 'winner', 'celebrate'],
  },
];

const DECISION_PATTERN =
  /\b(decided|approved|will launch|rolling out|action|next step|starting from|effective|target|plan to|implement|introduce|mandatory|focus on|goal|priority|deliver)\b/i;

const SHOUTOUT_PATTERN =
  /\b(congrat|kudos|appreciat|shoutout|shout-out|special thanks|proud of|award|star performer|best team|well done|great job|achieved|milestone|thank you to)\b/i;

const METRIC_PATTERN = /(\b\d+(?:\.\d+)?%|\b(?:rs\.?|inr|₹)\s?\d[\d,.]*(?:\s?(?:cr|crore|lakhs?|lakh|k|m))?|\b\d+\+\s+[a-z]+|\bq[1-4]\s*\d{0,4}|\b\d+\s+(?:new|projects|lifts|elevators|cities|branches|employees|days|hours|months|clients|amc)\b)/i;

function cleanLine(line = '') {
  return String(line).replace(/\r/g, '').trim();
}

function stripBulletPrefix(line = '') {
  return line.replace(/^[-*•▪◦➤►→]+\s*/, '').replace(/^\d+[.)]\s+/, '').trim();
}

function isBulletLine(line = '') {
  return /^([-*•▪◦➤►→]+\s+|\d+[.)]\s+)/.test(line);
}

function isHeadingLine(line = '') {
  if (!line || line.length > 95) return false;
  if (/^#{1,4}\s+/.test(line)) return true;
  if (/^[A-Z0-9 &/\-–—]{4,60}:?$/.test(line) && /[A-Z]{3}/.test(line)) return true;
  if (/^[A-Za-z][A-Za-z0-9 &/\-–—()]{2,65}:$/.test(line)) return true;
  return false;
}

function cleanHeading(line = '') {
  return line
    .replace(/^#{1,4}\s+/, '')
    .replace(/:$/, '')
    .replace(/\*\*/g, '')
    .trim();
}

function toTitleCase(str = '') {
  if (!str) return '';
  if (str === str.toUpperCase() && str.length > 4) {
    return str
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function classifyTopic(text = '') {
  const lower = text.toLowerCase();
  let best = { kicker: 'LEADERSHIP UPDATE', accent: 'navy', score: 0 };
  for (const rule of TOPIC_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) score += 1;
    }
    if (score > best.score) {
      best = { kicker: rule.kicker, accent: rule.accent, score };
    }
  }
  return { kicker: best.kicker, accent: best.accent };
}

function splitIntoSentences(text = '') {
  return text
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);
}

function formatEditionLabel(meetingDate) {
  const d = meetingDate ? new Date(meetingDate) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  return valid.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) + ' Edition';
}

function shortenLabel(text = '', maxLen = 52) {
  const clean = stripBulletPrefix(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

export function generateMagazineFromRawContent({
  rawContent = '',
  meetingTitle = '',
  meetingDate = null,
  attendees = '',
  theme = 'navy-executive',
  coverTag = 'MANAGEMENT DIGEST',
}) {
  const text = String(rawContent || '').replace(/\r\n/g, '\n').trim();
  const rawLines = text.split('\n').map(cleanLine);
  const nonEmptyLines = rawLines.filter(Boolean);

  // Word count & reading time
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const readingTimeMinutes = Math.max(1, Math.min(15, Math.ceil(wordCount / 160)));

  // Parse into sections cleanly
  const parsedSections = [];
  let currentSection = null;
  let preambleLines = [];

  for (const line of nonEmptyLines) {
    if (isHeadingLine(line)) {
      if (currentSection && (currentSection.body || currentSection.bullets.length > 0)) {
        parsedSections.push(currentSection);
      }
      const headingText = toTitleCase(cleanHeading(line));
      const topic = classifyTopic(headingText);
      currentSection = {
        kicker: topic.kicker,
        heading: headingText,
        bodyParts: [],
        bullets: [],
        accent: topic.accent,
      };
      continue;
    }

    // Inline "Heading: body text" detection when line has a short bold-like prefix before colon
    const colonMatch = !isBulletLine(line) && line.match(/^([A-Za-z][A-Za-z0-9 &/\-]{2,42}):\s+(.{18,})$/);
    if (colonMatch) {
      if (currentSection && (currentSection.bodyParts.length > 0 || currentSection.bullets.length > 0)) {
        parsedSections.push(currentSection);
      }
      const headingText = toTitleCase(colonMatch[1].trim());
      const contentText = colonMatch[2].trim();
      const topic = classifyTopic(`${headingText} ${contentText}`);
      currentSection = {
        kicker: topic.kicker,
        heading: headingText,
        bodyParts: [contentText],
        bullets: [],
        accent: topic.accent,
      };
      continue;
    }

    if (currentSection) {
      if (isBulletLine(line)) {
        currentSection.bullets.push(stripBulletPrefix(line));
      } else {
        currentSection.bodyParts.push(line);
      }
    } else {
      preambleLines.push(line);
    }
  }

  if (currentSection && (currentSection.bodyParts.length > 0 || currentSection.bullets.length > 0)) {
    parsedSections.push(currentSection);
  }

  // Fallback when HR pastes raw paragraphs or plain bullets without explicit headings
  let sections = parsedSections.map((s) => {
    const body = s.bodyParts.join(' ').trim();
    const topic = classifyTopic(`${s.heading} ${body} ${s.bullets.join(' ')}`);
    return {
      kicker: topic.kicker,
      heading: s.heading,
      body,
      bullets: s.bullets,
      accent: topic.accent,
    };
  });

  if (sections.length === 0) {
    // Group by blank-line blocks first
    const blocks = text
      .split(/\n\s*\n+/)
      .map((b) => b.trim())
      .filter(Boolean);

    if (blocks.length >= 2) {
      sections = blocks.map((block, idx) => {
        const bLines = block.split('\n').map(cleanLine).filter(Boolean);
        const bulletItems = bLines.filter(isBulletLine).map(stripBulletPrefix);
        const proseLines = bLines.filter((l) => !isBulletLine(l));
        const combined = `${proseLines.join(' ')} ${bulletItems.join(' ')}`.trim();
        const topic = classifyTopic(combined);

        let heading =
          proseLines.length > 1 && proseLines[0].length <= 80
            ? toTitleCase(cleanHeading(proseLines[0]))
            : topic.kicker === 'LEADERSHIP UPDATE'
            ? `Leadership Spotlight ${idx + 1}`
            : toTitleCase(topic.kicker.toLowerCase());

        const body =
          proseLines.length > 1 && proseLines[0].length <= 80
            ? proseLines.slice(1).join(' ')
            : proseLines.join(' ');

        return {
          kicker: topic.kicker,
          heading,
          body,
          bullets: bulletItems,
          accent: topic.accent,
        };
      });
    } else {
      // Single block: check if bullet list or single paragraph
      const bullets = nonEmptyLines.filter(isBulletLine).map(stripBulletPrefix);
      const prose = nonEmptyLines.filter((l) => !isBulletLine(l));

      if (bullets.length >= 3) {
        // Group bullets by topic
        const grouped = new Map();
        for (const item of bullets) {
          const topic = classifyTopic(item);
          const key = topic.kicker;
          if (!grouped.has(key)) {
            grouped.set(key, {
              kicker: topic.kicker,
              heading: toTitleCase(topic.kicker.toLowerCase()),
              body: '',
              bullets: [],
              accent: topic.accent,
            });
          }
          grouped.get(key).bullets.push(item);
        }
        sections = Array.from(grouped.values());
      } else {
        // Chunk sentences cleanly into 2-3 readable magazine sections
        const sentences = splitIntoSentences(text);
        const chunkSize = Math.max(2, Math.ceil(sentences.length / 3));
        for (let i = 0; i < sentences.length; i += chunkSize) {
          const chunk = sentences.slice(i, i + chunkSize).join(' ');
          const topic = classifyTopic(chunk);
          sections.push({
            kicker: topic.kicker,
            heading:
              i === 0
                ? 'Inside the Leadership Table'
                : topic.kicker === 'LEADERSHIP UPDATE'
                ? `Key Focus Area ${Math.floor(i / chunkSize) + 1}`
                : toTitleCase(topic.kicker.toLowerCase()),
            body: chunk,
            bullets: [],
            accent: topic.accent,
          });
        }
        if (sections.length === 0 && prose.length > 0) {
          sections.push({
            kicker: 'LEADERSHIP UPDATE',
            heading: 'Management Brief',
            body: prose.join(' '),
            bullets: [],
            accent: 'navy',
          });
        }
      }
    }
  } else if (preambleLines.length > 0) {
    // Keep rich preamble text as an intro section if it wasn't just the title
    const preambleBullets = preambleLines.filter(isBulletLine).map(stripBulletPrefix);
    const preambleProse = preambleLines.filter((l) => !isBulletLine(l));
    if (preambleBullets.length > 0 || preambleProse.join(' ').length > 120) {
      sections.unshift({
        kicker: 'OPENING BRIEF',
        heading: 'Meeting Overview',
        body: preambleProse.join(' '),
        bullets: preambleBullets,
        accent: 'navy',
      });
    }
  }

  // Extract all candidate lines/sentences for Takeaways, Shoutouts, Highlights, and Pull Quote
  const allStatements = [];
  for (const line of nonEmptyLines) {
    if (!isHeadingLine(line)) {
      const stripped = stripBulletPrefix(line);
      if (stripped.length >= 12) allStatements.push(stripped);
    }
  }
  const allSentences = splitIntoSentences(text);
  const pool = allStatements.length >= 3 ? allStatements : allSentences;

  // 1. Key Takeaways & Decisions
  const keyTakeaways = [];
  for (const item of pool) {
    if (DECISION_PATTERN.test(item) && !keyTakeaways.includes(item)) {
      keyTakeaways.push(item);
    }
    if (keyTakeaways.length >= 5) break;
  }
  if (keyTakeaways.length === 0) {
    for (const sec of sections) {
      if (sec.bullets[0] && keyTakeaways.length < 4) keyTakeaways.push(sec.bullets[0]);
      else if (sec.body && keyTakeaways.length < 4) {
        const firstSent = splitIntoSentences(sec.body)[0] || sec.body;
        keyTakeaways.push(firstSent);
      }
    }
  }

  // 2. Shoutouts & Recognition
  const shoutouts = [];
  for (const item of pool) {
    if (SHOUTOUT_PATTERN.test(item) && !shoutouts.includes(item)) {
      shoutouts.push(item);
    }
    if (shoutouts.length >= 4) break;
  }

  // 3. At-a-Glance Highlights (metrics first, then top section headlines)
  const highlights = [];
  const seenHighlightValues = new Set();
  for (const item of pool) {
    const match = item.match(METRIC_PATTERN);
    if (match) {
      const val = match[1].trim();
      if (!seenHighlightValues.has(val.toLowerCase())) {
        seenHighlightValues.add(val.toLowerCase());
        const topic = classifyTopic(item);
        highlights.push({
          label: topic.kicker,
          value: val.toUpperCase(),
          detail: shortenLabel(item, 85),
        });
      }
    }
    if (highlights.length >= 3) break;
  }
  while (highlights.length < Math.min(3, sections.length)) {
    const sec = sections[highlights.length];
    highlights.push({
      label: sec.kicker,
      value: `0${highlights.length + 1}`,
      detail: shortenLabel(sec.heading, 75),
    });
  }

  // 4. Pull Quote (prefer quoted string in text, else most inspiring / strategic medium sentence)
  let pullQuoteText = '';
  const quotedMatch = text.match(/["“]([^"”]{25,220})["”]/);
  if (quotedMatch) {
    pullQuoteText = quotedMatch[1].trim();
  } else {
    const scored = pool
      .filter((s) => s.length >= 35 && s.length <= 210)
      .map((s) => {
        let score = 0;
        if (/\b(together|vision|future|team|proud|customer|excellence|growth|safety|innovation|alpha|success|achieve|quality)\b/i.test(s)) {
          score += 3;
        }
        if (DECISION_PATTERN.test(s)) score += 1;
        if (SHOUTOUT_PATTERN.test(s)) score += 2;
        if (s.length >= 55 && s.length <= 150) score += 2;
        return { s, score };
      })
      .sort((a, b) => b.score - a.score);
    pullQuoteText =
      scored[0]?.s ||
      'Every milestone at Alpha Elevators is powered by our people — elevating quality, safety, and innovation together.';
  }

  // 5. Headline, Subheadline & Executive Lead Summary
  const cleanTitle = String(meetingTitle || '').trim();
  const headline =
    cleanTitle ||
    (preambleLines[0] && preambleLines[0].length <= 85 && !isBulletLine(preambleLines[0])
      ? toTitleCase(cleanHeading(preambleLines[0]))
      : sections[0]?.heading && sections[0].heading.length > 8
      ? `${sections[0].heading} & Leadership Highlights`
      : 'Alpha Elevators Leadership & Management Digest');

  const topThemes = Array.from(new Set(sections.map((s) => toTitleCase(s.kicker.toLowerCase())))).slice(0, 3);
  const subheadline =
    topThemes.length > 0
      ? `Inside our latest management meeting: ${topThemes.join(', ')} — curated for every Alpha Elevators team member.`
      : 'Key leadership updates, strategic wins, and upcoming milestones shared directly with every Alpha Elevators employee.';

  const leadParts = [];
  if (preambleLines.length > 0 && preambleLines.join(' ').length > 40) {
    leadParts.push(preambleLines.map(stripBulletPrefix).join(' '));
  } else {
    for (const sec of sections.slice(0, 2)) {
      const snippet = sec.body ? splitIntoSentences(sec.body)[0] || sec.body : sec.bullets[0] || '';
      if (snippet) leadParts.push(snippet);
    }
  }
  const executiveSummary =
    leadParts.join(' ').trim().slice(0, 520) ||
    'Here is your executive recap from the latest Alpha Elevators management meeting, highlighting our shared goals, progress, and team priorities ahead.';

  const pullQuoteAttribution = attendees
    ? `From the Leadership Table (${attendees.split(',')[0].trim()})`
    : 'Alpha Elevators Management Team';

  return {
    editionLabel: formatEditionLabel(meetingDate),
    meetingTitle: cleanTitle || headline,
    meetingDate: meetingDate ? new Date(meetingDate) : new Date(),
    attendees: String(attendees || '').trim(),
    headline,
    subheadline,
    coverTag: String(coverTag || 'MANAGEMENT DIGEST').trim().toUpperCase(),
    theme,
    executiveSummary,
    pullQuote: {
      text: pullQuoteText,
      attribution: pullQuoteAttribution,
    },
    highlights,
    sections: sections.slice(0, 8),
    keyTakeaways: keyTakeaways.slice(0, 6),
    shoutouts: shoutouts.slice(0, 4),
    readingTimeMinutes,
  };
}
