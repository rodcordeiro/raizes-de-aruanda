import { listPermissions } from "@/lib/rbac";

export default async function Page() {
  const result = await listPermissions();
  return (
    <>
      <h1>Permissões</h1>
      {!result.ok ? <p role="alert">{result.message}</p> : result.data.length ? (
        <ul>{result.data.map((item) => <li key={item.id}>{item.slug}</li>)}</ul>
      ) : <p>Nenhum registro encontrado.</p>}
    </>
  );
}
