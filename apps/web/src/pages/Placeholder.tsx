import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui/PageHeader';

export default function Placeholder({ title, note }: { title: string; note: string }) {
  return (
    <>
      <PageHeader title={title} intro={note} />
      <div className="wrap flex flex-wrap gap-3 py-10"><Link to="/" className="btn-primary">Back to home</Link><Link to="/plan" className="btn-ghost">Plan a trip</Link></div>
    </>
  );
}
