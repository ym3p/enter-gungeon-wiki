const API = "https://enter-the-gungeon.fandom.com/ru/api.php";
async function sr(q) {
  const r = await fetch(`${API}?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=10&format=json`);
  const d = await r.json();
  if (d.error) return [`ERR ${d.error.code}`];
  return (d.query.search || []).map(s => s.title);
}
for (const q of ["Буллет Кин", "Кин", "патронщик", "Шанс-патронщик", "Ветеран", "Буклет", "Книжечк", "Bookllet", "Booklet", "Ключ-патронщик"]) {
  console.log(`--- ${q}`);
  for (const t of await sr(q)) console.log("   ", t);
}