import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/UI';
import CandidateFormModal from '../../components/CandidateFormModal';

export default function EmployeeReferPage() {
  const navigate = useNavigate();

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Refer a Candidate"
        subtitle="Submit candidate information and upload their resume. You will receive automatic notifications as they progress through recruitment stages."
      />
      <CandidateFormModal
        inline
        onSuccess={() => navigate('/employee/referrals')}
      />
    </div>
  );
}
