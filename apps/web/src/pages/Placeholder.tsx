import { Link } from 'react-router-dom';
import { Logo } from '../components/brand/Logo';

export default function Placeholder({ title, note }: { title: string; note: string }) {
  return (
    <div className="wrap max-w-xl py-20 text-center">
      <Logo iconOnly className="mx-auto h-16" />
      <h1 className="mt-4 text-3xl font-extrabold">{title}</h1>
      <p className="mt-4 text-muted">{note}</p>
      <Link to="/" className="btn-primary mt-6">Back to home</Link>
    </div>
  );
}
