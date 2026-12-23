import AssistantPanel from '../components/AssistantPanel.jsx';

export default function AssistantView({ categories, onCreateBook }) {
  return (
    <main className="page">
      <AssistantPanel categories={categories} onCreateBook={onCreateBook} />
    </main>
  );
}
