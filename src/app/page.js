import ObservatoryWorkspace from "@/components/solar-system/ObservatoryWorkspace";

export default async function HomePage({ searchParams }) {
  const params = await searchParams;
  const initialBodyId = typeof params?.body === "string" ? params.body : null;

  return <ObservatoryWorkspace initialBodyId={initialBodyId} />;
}
