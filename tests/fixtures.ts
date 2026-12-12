import type { Analysis } from "@/types/api";

const bi = (en: string, ur: string) => ({ en, ur });

export const ANALYSIS: Analysis = {
  id: "7a7a7a7a-0000-4000-8000-000000000007",
  document_id: "3a3a3a3a-0000-4000-8000-000000000003",
  document_name: "rent.pdf",
  document_type: "Rental agreement",
  summary: "A one-year rental agreement.",
  status: "completed",
  model: "openai/gpt-oss-120b",
  created_at: "2026-12-12T10:00:00",
  risk_counts: { HIGH: 1, MEDIUM: 0, LOW: 0, NEEDS_REVIEW: 1 },
  result: {
    overview: {
      document_type: "Rental agreement",
      title: "Tenancy Agreement",
      purpose: bi("Renting a house.", "مکان کرایے پر دینا۔"),
      parties: [{ name: "Ahmed Khan", role: "Landlord" }],
      main_subject: "House rent",
      summary: bi("A one-year rental agreement in Lahore.", "لاہور میں ایک سال کا کرایہ نامہ۔"),
    },
    clauses: [
      {
        clause_name: "Rent",
        category: "payment",
        original_text: "The tenant shall pay PKR 45,000 by the 5th of each month.",
        explanation: bi("You pay 45,000 every month.", "آپ ہر ماہ 45,000 روپے دیں گے۔"),
        importance: "HIGH",
        page: 1,
        verified_in_document: true,
      },
    ],
    risks: [
      {
        title: "Low risk item",
        level: "LOW",
        original_text: "",
        explanation: bi("Minor.", "معمولی۔"),
        why_it_matters: bi("", ""),
        consequence: bi("", ""),
        lawyer_question: bi("", ""),
        page: null,
        verified_in_document: false,
      },
      {
        title: "Forfeiture of deposit",
        level: "HIGH",
        original_text: "The security deposit shall be forfeited in full.",
        explanation: bi("You may lose your whole deposit.", "آپ کی پوری زرِ ضمانت ضبط ہو سکتی ہے۔"),
        why_it_matters: bi("It is three months of rent.", "یہ تین ماہ کا کرایہ ہے۔"),
        consequence: bi("Loss of PKR 135,000.", "135,000 روپے کا نقصان۔"),
        lawyer_question: bi("Can the forfeiture be limited?", "کیا ضبطی کو محدود کیا جا سکتا ہے؟"),
        page: 2,
        verified_in_document: false,
      },
    ],
    obligations: [],
    important_dates: [
      {
        label: bi("Rent due", "کرایہ کی تاریخ"),
        date_text: "5th of each month",
        date_iso: null,
        kind: "payment",
        needs_review: true,
        note: bi("", ""),
        page: 1,
      },
    ],
    lawyer_questions: [{ question: bi("Is the deposit refundable?", "کیا زرِ ضمانت واپس ملے گی؟"), related_to: "Deposit" }],
    assessment: {
      summary: bi("Mostly standard but the deposit clause is one-sided.", "زیادہ تر عام شرائط ہیں۔"),
      main_concerns: [bi("Deposit forfeiture", "زرِ ضمانت کی ضبطی")],
      important_obligations: [],
      clauses_needing_attention: ["Deposit"],
      next_steps: [],
    },
    processing_notes: [],
  },
};
