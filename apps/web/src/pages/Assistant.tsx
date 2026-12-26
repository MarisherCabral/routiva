import { Chat } from '../components/assistant/Chat';
import { PageHeader } from '../components/ui/PageHeader';

export default function Assistant() {
  return (
    <>
      <PageHeader title="Routiva AI" intro="Ask in English, Filipino or Taglish. Without an AI key, or when signed out, it answers in basic mode." />
      <div className="wrap max-w-2xl py-8"><div className="card"><Chat /></div></div>
    </>
  );
}
