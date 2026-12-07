export default function AnatomyPage() {
  const notes = [
    {
      title: "Upper Limb Muscles",
      description: "Detailed study notes covering the muscles of the upper limb.",
      href: "/anatomy/notes/Upper%20Limb%20Muscles%20%E2%80%93%20Notes.html",
      pdf: "/anatomy/notes/upper-limb-muscles.pdf",
    },
    {
      title: "Clavicle & Scapula",
      description: "Study notes on the clavicle and scapula bones.",
      href: "/anatomy/notes/clavicle-scapula.html",
      pdf: "/anatomy/notes/clavicle-scapula.pdf",
    },
    {
      title: "Brachial Plexus",
      description: "Detailed notes on the brachial plexus, cords, and main nerves.",
      href: "/anatomy/notes/brachial-plexus.html",
      pdf: "/anatomy/notes/brachial-plexus.pdf",
    },
  ];

  return (
    <main className="mx-auto mt-10 max-w-4xl p-6">
      <h1 className="mb-6 text-3xl font-bold text-gray-900">Anatomy Notes</h1>
      <p className="mb-8 text-gray-600">
        Open the online notes or download a PDF copy for offline study.
      </p>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {notes.map((note) => (
          <article key={note.title} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-2 text-xl font-semibold text-blue-700">{note.title}</h2>
            <p className="mb-5 text-sm text-gray-600">{note.description}</p>
            <div className="flex flex-wrap gap-3">
              <a
                href={note.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-blue-600 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
              >
                Open Notes
              </a>
              <a
                href={note.pdf}
                download
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Download PDF
              </a>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
