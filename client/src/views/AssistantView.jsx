import AssistantPanel from '../components/AssistantPanel.jsx';

export default function AssistantView({ categories, onCreateBook }) {
  return (
    <main className="page" id="main-content">
      <AssistantPanel categories={categories} onCreateBook={onCreateBook} />
    </main>
  );
}
