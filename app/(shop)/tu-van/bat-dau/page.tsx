import { getAdvisorQuestions, parseAnswers } from "@/lib/advisor";
import { AdvisorWizard } from "@/components/advisor-wizard";
import { Breadcrumbs } from "@/components/ui";

export const metadata = { title: "Khảo sát nhu cầu – SmartChoice" };

export default async function AdvisorStart({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const initial = parseAnswers(await searchParams);
  return (
    <div className="container-page max-w-4xl pt-6">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "SmartChoice", href: "/tu-van" }, { label: "Khảo sát nhu cầu" }]} />
      <h1 className="mb-6 text-3xl font-bold">Trợ lý tư vấn SmartChoice</h1>
      <AdvisorWizard questions={getAdvisorQuestions()} initial={initial} />
    </div>
  );
}
