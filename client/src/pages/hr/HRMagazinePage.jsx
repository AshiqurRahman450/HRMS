import { useEffect, useState } from 'react';
import {
  BookOpen,
  Sparkles,
  Send,
  Save,
  Eye,
  Edit3,
  Trash2,
  Upload,
  CheckCircle2,
  FileText,
  Users,
  Heart,
  Plus,
  X,
  Wand2,
  EyeOff,
} from 'lucide-react';
import api from '../../services/api';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../components/UI';
import MagazineRenderer, { MAGAZINE_THEMES } from '../../components/MagazineRenderer';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate, toInputDate } from '../../utils/formatters';

const SAMPLE_MEETING_NOTES = `Q4 Leadership & Operations Review

Growth & New Orders:
- Alpha Elevators achieved 28% YoY growth in new lift installations and crossed 450+ active AMC contracts across Chennai and Bengaluru.
- Management approved expanding our field service operations to 2 new branches in Coimbatore and Hyderabad starting next quarter.

Operations & Safety Excellence:
- The Installation & Maintenance team achieved zero safety incidents for 180 consecutive days.
- Effective next month, all site engineers will use our new digital checklist inside the HRMS portal for faster commissioning sign-offs.

People, Culture & Welfare:
- "Our technicians and engineers are the true pillars of Alpha Elevators — when our team grows, every customer feels the difference."
- Management approved a new Quarterly Innovation Award for standout ideas submitted through the Employee Ideas Box.
- Training sessions on next-gen gearless traction drives will roll out for all operations teams starting 15th next month.

Recognition & Shoutouts:
- Congratulations to the Chennai South Service Team for achieving a 99.2% on-time AMC response rate!
- Special appreciation to the HR & Operations team for onboarding 18 new lift technicians smoothly this quarter.`;

export default function HRMagazinePage() {
  const toast = useToast();

  const [issues, setIssues] = useState([]);
  const [summary, setSummary] = useState({
    totalIssues: 0,
    publishedCount: 0,
    draftCount: 0,
    totalReads: 0,
    totalReactions: 0,
  });
  const [loading, setLoading] = useState(true);

  // Studio Inputs
  const [editingId, setEditingId] = useState(null);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingDate, setMeetingDate] = useState(toInputDate(new Date()));
  const [attendees, setAttendees] = useState('Managing Director, Department Heads, HR');
  const [coverTag, setCoverTag] = useState('MANAGEMENT DIGEST');
  const [theme, setTheme] = useState('navy-executive');
  const [rawContent, setRawContent] = useState('');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState('');

  // Auto-Generated Magazine State
  const [generated, setGenerated] = useState(null);
  const [studioTab, setStudioTab] = useState('preview'); // 'preview' | 'edit'
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  // Full Reader Modal for Saved Issues
  const [viewIssue, setViewIssue] = useState(null);

  const loadIssues = async () => {
    setLoading(true);
    try {
      const res = await api.get('/magazines');
      setIssues(res.data.data || []);
      if (res.data.summary) setSummary(res.data.summary);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssues();
  }, []);

  useEffect(() => {
    if (!coverFile) {
      setCoverPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return '';
      });
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setCoverPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  const resetStudio = () => {
    setEditingId(null);
    setMeetingTitle('');
    setMeetingDate(toInputDate(new Date()));
    setAttendees('Managing Director, Department Heads, HR');
    setCoverTag('MANAGEMENT DIGEST');
    setTheme('navy-executive');
    setRawContent('');
    setCoverFile(null);
    setGenerated(null);
    setStudioTab('preview');
  };

  const handleAutoGenerate = async () => {
    if (!rawContent.trim()) {
      return toast.error('Please paste your management meeting notes first.');
    }
    setGenerating(true);
    try {
      const res = await api.post('/magazines/generate-preview', {
        rawContent,
        meetingTitle,
        meetingDate,
        attendees,
        theme,
        coverTag,
      });
      setGenerated({
        ...res.data.data,
        coverImageUrl: generated?.coverImageUrl || '',
        issueNumber: generated?.issueNumber || null,
        issueCode: generated?.issueCode || '',
      });
      setStudioTab('preview');
      toast.success('Magazine automatically generated! Preview it below or post to all employees.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveOrPublish = async (publishNow = false) => {
    if (!rawContent.trim()) {
      return toast.error('Please paste management meeting notes first.');
    }

    setSaving(true);
    try {
      let magazineData = generated;
      // Auto-generate seamlessly if HR clicks Post directly after pasting!
      if (!magazineData) {
        const genRes = await api.post('/magazines/generate-preview', {
          rawContent,
          meetingTitle,
          meetingDate,
          attendees,
          theme,
          coverTag,
        });
        magazineData = genRes.data.data;
        setGenerated(magazineData);
      }

      const fd = new FormData();
      fd.append('rawContent', rawContent.trim());
      fd.append('meetingTitle', meetingTitle.trim() || magazineData.meetingTitle || '');
      fd.append('meetingDate', meetingDate || '');
      fd.append('attendees', attendees.trim());
      fd.append('coverTag', coverTag.trim() || 'MANAGEMENT DIGEST');
      fd.append('theme', theme);
      fd.append('editionLabel', magazineData.editionLabel || '');
      fd.append('headline', magazineData.headline || '');
      fd.append('subheadline', magazineData.subheadline || '');
      fd.append('executiveSummary', magazineData.executiveSummary || '');
      fd.append('readingTimeMinutes', String(magazineData.readingTimeMinutes || 2));
      fd.append('pullQuote', JSON.stringify(magazineData.pullQuote || {}));
      fd.append('highlights', JSON.stringify(magazineData.highlights || []));
      fd.append('sections', JSON.stringify(magazineData.sections || []));
      fd.append('keyTakeaways', JSON.stringify(magazineData.keyTakeaways || []));
      fd.append('shoutouts', JSON.stringify(magazineData.shoutouts || []));
      fd.append('publishNow', String(publishNow));
      if (coverFile) {
        fd.append('coverImage', coverFile);
      }

      if (editingId) {
        await api.put(`/magazines/${editingId}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (publishNow) {
          const pubRes = await api.post(`/magazines/${editingId}/publish`);
          toast.success(pubRes.data.message);
        } else {
          toast.success('Magazine issue updated successfully.');
        }
      } else {
        const res = await api.post('/magazines', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success(res.data.message);
      }

      resetStudio();
      loadIssues();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleLoadIntoStudio = (issue) => {
    setEditingId(issue._id);
    setMeetingTitle(issue.meetingTitle || '');
    setMeetingDate(toInputDate(issue.meetingDate));
    setAttendees(issue.attendees || '');
    setCoverTag(issue.coverTag || 'MANAGEMENT DIGEST');
    setTheme(issue.theme || 'navy-executive');
    setRawContent(issue.rawContent || '');
    setCoverFile(null);
    setGenerated(issue);
    setStudioTab('preview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublishExisting = async (issue) => {
    try {
      const res = await api.post(`/magazines/${issue._id}/publish`);
      toast.success(res.data.message);
      loadIssues();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleUnpublishExisting = async (issue) => {
    try {
      const res = await api.post(`/magazines/${issue._id}/unpublish`);
      toast.success(res.data.message);
      loadIssues();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteIssue = async (issue) => {
    if (!window.confirm(`Delete Magazine Issue #${String(issue.issueNumber).padStart(2, '0')} ("${issue.headline}")?`)) {
      return;
    }
    try {
      const res = await api.delete(`/magazines/${issue._id}`);
      toast.success(res.data.message);
      if (editingId === issue._id) resetStudio();
      loadIssues();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const updateGeneratedField = (field, value) => {
    setGenerated((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const updateSection = (idx, field, value) => {
    setGenerated((prev) => {
      if (!prev) return prev;
      const next = [...(prev.sections || [])];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, sections: next };
    });
  };

  const addBlankSection = () => {
    setGenerated((prev) =>
      prev
        ? {
            ...prev,
            sections: [
              ...(prev.sections || []),
              { kicker: 'FEATURE STORY', heading: 'New Magazine Section', body: '', bullets: [], accent: 'teal' },
            ],
          }
        : prev
    );
  };

  const removeSection = (idx) => {
    setGenerated((prev) =>
      prev ? { ...prev, sections: (prev.sections || []).filter((_, i) => i !== idx) } : prev
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Management Magazine Studio"
        subtitle="Paste your management meeting notes to automatically generate a corporate magazine and publish it to all employees"
        actions={
          editingId ? (
            <button type="button" onClick={resetStudio} className="btn-secondary">
              <X className="w-4 h-4" /> Cancel Editing &amp; Start New Issue
            </button>
          ) : null
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard label="Total Issues" value={summary.totalIssues} icon={BookOpen} accent="navy" />
        <StatCard label="Published to All" value={summary.publishedCount} icon={CheckCircle2} accent="emerald" />
        <StatCard label="Drafts" value={summary.draftCount} icon={FileText} accent="amber" />
        <StatCard label="Employee Reads" value={summary.totalReads} icon={Users} accent="blue" />
        <StatCard label="Team Reactions" value={summary.totalReactions} icon={Heart} accent="rose" />
      </div>

      {/* Paste & Auto-Generate Studio */}
      <div className="card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-navy-800 text-tealbrand-400">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy-900">
                {editingId
                  ? `Editing Magazine Issue #${String(generated?.issueNumber || '').padStart(2, '0')}`
                  : 'Paste Management Meeting Content → Auto-Generate Magazine'}
              </h2>
              <p className="text-xs text-slate-500">
                Paste raw minutes, bullet points, or meeting summary — our layout engine formats headlines, articles, pull quotes, highlights &amp; decisions automatically.
              </p>
            </div>
          </div>
          {!rawContent && (
            <button
              type="button"
              onClick={() => {
                setMeetingTitle('Q4 Leadership & Operations Review');
                setRawContent(SAMPLE_MEETING_NOTES);
              }}
              className="btn-secondary text-xs shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Load Sample Notes
            </button>
          )}
        </div>

        {/* Meeting Metadata Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="label-text">Meeting Title (Optional — auto-detected if blank)</label>
            <input
              placeholder="e.g., Monthly Management Townhall / Q4 Strategy Meeting"
              value={meetingTitle}
              onChange={(e) => setMeetingTitle(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Meeting Date</label>
            <input
              type="date"
              value={meetingDate}
              onChange={(e) => setMeetingDate(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Cover Tag</label>
            <input
              placeholder="MANAGEMENT DIGEST"
              value={coverTag}
              onChange={(e) => setCoverTag(e.target.value)}
              className="input-field uppercase"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-end">
          <div>
            <label className="label-text">Leadership Attendees (Optional)</label>
            <input
              placeholder="e.g., Managing Director, VP Ops, HR Head"
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              className="input-field"
            />
          </div>

          {/* Magazine Visual Theme Picker */}
          <div>
            <label className="label-text">Magazine Theme</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {MAGAZINE_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTheme(t.id);
                    if (generated) updateGeneratedField('theme', t.id);
                  }}
                  className={`p-1.5 rounded-lg border text-left transition-all ${
                    theme === t.id
                      ? 'border-blue-600 ring-2 ring-blue-500/25 bg-blue-50/40'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className={`h-5 rounded bg-gradient-to-r ${t.swatch}`} />
                  <p className="text-[10px] font-bold text-slate-700 truncate mt-1">{t.name.split(' ')[0]}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Optional Cover Photo */}
          <div>
            <label className="label-text">Optional Cover Photo (PNG/JPG)</label>
            <div className="flex items-center gap-2">
              <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-navy-800 cursor-pointer truncate">
                <Upload className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate">{coverFile ? coverFile.name : 'Upload Cover Banner'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
              {coverFile && (
                <button
                  type="button"
                  onClick={() => setCoverFile(null)}
                  className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                  title="Remove cover photo"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Raw Content Paste Area */}
        <div>
          <label className="label-text">Paste Management Meeting Content / Minutes *</label>
          <textarea
            rows={8}
            placeholder="Paste your entire management meeting notes, bullet points, announcements, recognitions, or leadership quotes here..."
            value={rawContent}
            onChange={(e) => setRawContent(e.target.value)}
            className="input-field font-sans text-sm leading-relaxed"
          />
        </div>

        {/* Studio Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={generating || !rawContent.trim()}
            onClick={handleAutoGenerate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-navy-800 to-teal-700 hover:from-navy-900 hover:to-teal-800 text-white text-sm font-bold shadow-sm transition-all disabled:opacity-50"
          >
            <Wand2 className="w-4 h-4" />
            {generating ? 'Generating Magazine...' : generated ? 'Re-Generate Magazine Layout' : 'Auto-Generate Magazine'}
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={saving || !rawContent.trim()}
              onClick={() => handleSaveOrPublish(false)}
              className="btn-secondary"
            >
              <Save className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Save as Draft'}
            </button>
            <button
              type="button"
              disabled={saving || !rawContent.trim()}
              onClick={() => handleSaveOrPublish(true)}
              className="btn-primary bg-emerald-600 hover:bg-emerald-700"
            >
              <Send className="w-4 h-4" />
              {saving ? 'Publishing...' : 'Post Magazine to All Employees'}
            </button>
          </div>
        </div>
      </div>

      {/* Generated Live Preview & Editorial Fine-Tuner */}
      {generated && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStudioTab('preview')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                  studioTab === 'preview'
                    ? 'bg-navy-800 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Eye className="w-3.5 h-3.5" /> Live Magazine Preview
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('edit')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                  studioTab === 'edit'
                    ? 'bg-navy-800 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" /> Customize Headlines &amp; Sections
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveOrPublish(false)}
                className="btn-secondary text-xs"
              >
                <Save className="w-3.5 h-3.5" /> Save Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveOrPublish(true)}
                className="btn-primary bg-emerald-600 hover:bg-emerald-700 text-xs"
              >
                <Send className="w-3.5 h-3.5" /> {saving ? 'Posting...' : 'Post to All Employees'}
              </button>
            </div>
          </div>

          {studioTab === 'preview' ? (
            <MagazineRenderer
              magazine={{ ...generated, theme, coverTag, attendees }}
              coverPreviewUrl={coverPreviewUrl}
              isPreview
            />
          ) : (
            <div className="card p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Magazine Headline</label>
                  <input
                    value={generated.headline || ''}
                    onChange={(e) => updateGeneratedField('headline', e.target.value)}
                    className="input-field font-bold"
                  />
                </div>
                <div>
                  <label className="label-text">Edition Label</label>
                  <input
                    value={generated.editionLabel || ''}
                    onChange={(e) => updateGeneratedField('editionLabel', e.target.value)}
                    className="input-field"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label-text">Subheadline / Deck</label>
                  <input
                    value={generated.subheadline || ''}
                    onChange={(e) => updateGeneratedField('subheadline', e.target.value)}
                    className="input-field"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label-text">Executive Lead Summary</label>
                  <textarea
                    rows={3}
                    value={generated.executiveSummary || ''}
                    onChange={(e) => updateGeneratedField('executiveSummary', e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Leadership Pull Quote</label>
                  <textarea
                    rows={2}
                    value={generated.pullQuote?.text || ''}
                    onChange={(e) =>
                      updateGeneratedField('pullQuote', {
                        ...(generated.pullQuote || {}),
                        text: e.target.value,
                      })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Quote Attribution</label>
                  <input
                    value={generated.pullQuote?.attribution || ''}
                    onChange={(e) =>
                      updateGeneratedField('pullQuote', {
                        ...(generated.pullQuote || {}),
                        attribution: e.target.value,
                      })
                    }
                    className="input-field"
                  />
                </div>
              </div>

              {/* Editable Feature Sections */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-navy-900">Magazine Article Sections ({generated.sections?.length || 0})</h4>
                  <button type="button" onClick={addBlankSection} className="btn-secondary text-xs">
                    <Plus className="w-3.5 h-3.5" /> Add Section
                  </button>
                </div>

                {(generated.sections || []).map((sec, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-navy-800">Section #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeSection(idx)}
                        className="text-xs font-semibold text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <input
                        placeholder="Category Kicker"
                        value={sec.kicker || ''}
                        onChange={(e) => updateSection(idx, 'kicker', e.target.value)}
                        className="input-field text-xs uppercase"
                      />
                      <input
                        placeholder="Section Heading"
                        value={sec.heading || ''}
                        onChange={(e) => updateSection(idx, 'heading', e.target.value)}
                        className="input-field text-xs font-bold md:col-span-2"
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Paragraph text..."
                      value={sec.body || ''}
                      onChange={(e) => updateSection(idx, 'body', e.target.value)}
                      className="input-field text-xs"
                    />
                    <textarea
                      rows={2}
                      placeholder="Bullet points (one per line)..."
                      value={(sec.bullets || []).join('\n')}
                      onChange={(e) =>
                        updateSection(
                          idx,
                          'bullets',
                          e.target.value
                            .split('\n')
                            .map((l) => l.trim())
                            .filter(Boolean)
                        )
                      }
                      className="input-field text-xs"
                    />
                  </div>
                ))}
              </div>

              {/* Key Decisions & Shoutouts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                <div>
                  <label className="label-text">Key Decisions &amp; Action Points (one per line)</label>
                  <textarea
                    rows={4}
                    value={(generated.keyTakeaways || []).join('\n')}
                    onChange={(e) =>
                      updateGeneratedField(
                        'keyTakeaways',
                        e.target.value
                          .split('\n')
                          .map((l) => l.trim())
                          .filter(Boolean)
                      )
                    }
                    className="input-field text-xs"
                  />
                </div>
                <div>
                  <label className="label-text">Team Appreciation / Shoutouts (one per line)</label>
                  <textarea
                    rows={4}
                    value={(generated.shoutouts || []).join('\n')}
                    onChange={(e) =>
                      updateGeneratedField(
                        'shoutouts',
                        e.target.value
                          .split('\n')
                          .map((l) => l.trim())
                          .filter(Boolean)
                      )
                    }
                    className="input-field text-xs"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Published & Draft Editions Shelf */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-navy-900">All Magazine Editions ({issues.length})</h3>
            <p className="text-xs text-slate-500">
              Published magazines appear immediately in every employee&apos;s portal under Company Magazine
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading magazine editions..." />
        ) : issues.length === 0 ? (
          <div className="card p-6">
            <EmptyState
              icon={BookOpen}
              title="No magazine issues created yet"
              description="Paste management meeting notes above and click Auto-Generate Magazine to publish your very first Alpha Pulse edition!"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {issues.map((issue) => {
              const tMeta = MAGAZINE_THEMES.find((t) => t.id === issue.theme) || MAGAZINE_THEMES[0];
              return (
                <div key={issue._id} className="card overflow-hidden flex flex-col">
                  {/* Mini Cover Banner */}
                  <div className={`p-5 text-white bg-gradient-to-br ${tMeta.swatch}`}>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest bg-white/15 px-2.5 py-0.5 rounded-full">
                        ISSUE #{String(issue.issueNumber).padStart(2, '0')} • {issue.editionLabel}
                      </span>
                      <StatusBadge status={issue.status} />
                    </div>
                    <h4 className="text-base font-extrabold leading-snug line-clamp-2">{issue.headline}</h4>
                    <p className="text-xs text-white/80 mt-1.5 line-clamp-2">{issue.subheadline}</p>
                  </div>

                  {/* Card Body & Stats */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2 text-xs text-slate-600">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-semibold text-teal-700">{issue.issueCode}</span>
                        <span>Meeting: {formatDate(issue.meetingDate)}</span>
                      </div>
                      <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          <Eye className="w-3.5 h-3.5 text-blue-600" /> {issue.uniqueReads || 0} reads
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          <Heart className="w-3.5 h-3.5 text-rose-500" /> {issue.reactionCounts?.total || 0} reactions
                        </span>
                        <span>{issue.sections?.length || 0} articles</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setViewIssue(issue)}
                        className="btn-secondary text-xs py-1.5 px-2.5"
                      >
                        <Eye className="w-3.5 h-3.5" /> Read
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadIntoStudio(issue)}
                        className="btn-secondary text-xs py-1.5 px-2.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      {issue.status === 'Draft' ? (
                        <button
                          type="button"
                          onClick={() => handlePublishExisting(issue)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <Send className="w-3.5 h-3.5" /> Post to All
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUnpublishExisting(issue)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold"
                        >
                          <EyeOff className="w-3.5 h-3.5" /> Unpublish
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteIssue(issue)}
                        className="ml-auto p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        title="Delete issue"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Full Magazine Reader Modal */}
      <Modal
        open={Boolean(viewIssue)}
        onClose={() => setViewIssue(null)}
        title={`Magazine Preview — ${viewIssue?.issueCode || ''}`}
        subtitle={viewIssue ? `${viewIssue.status} • ${viewIssue.editionLabel}` : ''}
        maxWidth="max-w-5xl"
      >
        {viewIssue && <MagazineRenderer magazine={viewIssue} isPreview={false} />}
      </Modal>
    </div>
  );
}
