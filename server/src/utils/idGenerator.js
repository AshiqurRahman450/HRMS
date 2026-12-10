import Counter from '../models/Counter.js';

async function getNextSequence(key) {
  const counter = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return counter.seq;
}

export async function generateCandidateId(year = new Date().getFullYear()) {
  const seq = await getNextSequence(`CANDIDATE_${year}`);
  return `AE-CAN-${year}-${String(seq).padStart(4, '0')}`;
}

export async function generateEmployeeId(year = new Date().getFullYear()) {
  const seq = await getNextSequence(`EMPLOYEE_${year}`);
  return `AE-EMP-${year}-${String(seq).padStart(4, '0')}`;
}

export async function generateOfferNumber(prefix = 'AE:HRD:OL', year = new Date().getFullYear()) {
  const seq = await getNextSequence(`OFFER_${year}`);
  return `${prefix}:${year}:${String(seq).padStart(4, '0')}`;
}

export async function generateAgencyCode() {
  const seq = await getNextSequence('AGENCY');
  return `AE-AG-${String(seq).padStart(4, '0')}`;
}
