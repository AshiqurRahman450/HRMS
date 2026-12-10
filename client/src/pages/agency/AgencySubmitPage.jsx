import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/UI';
import CandidateFormModal from '../../components/CandidateFormModal';
import { useAuth } from '../../context/AuthContext';

export default function AgencySubmitPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Submit Candidate Profile"
        subtitle={`Submitting on behalf of ${user?.agencyRef?.name || 'your recruitment agency'}. Duplicate email/mobile records are automatically checked.`}
      />
      <CandidateFormModal
        inline
        onSuccess={() => navigate('/agency/candidates')}
      />
    </div>
  );
}
