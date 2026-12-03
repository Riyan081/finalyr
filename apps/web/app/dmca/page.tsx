"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Shield,
  AlertTriangle,
  FileText,
  CheckCircle2,
  ArrowLeft,
  Send,
  Scale,
  BookOpen,
  Ban,
} from "lucide-react";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import { toast } from "sonner";
import { dmcaApi } from "@/lib/api";

type ReportType = "dmca" | "copyright" | "trademark" | "other";

interface FormData {
  reportType: ReportType;
  reporterName: string;
  reporterEmail: string;
  reporterRelation: string;
  productUrl: string;
  originalWorkUrl: string;
  description: string;
  swornStatement: boolean;
  goodFaithStatement: boolean;
  signature: string;
}

const INITIAL_FORM: FormData = {
  reportType: "dmca",
  reporterName: "",
  reporterEmail: "",
  reporterRelation: "",
  productUrl: "",
  originalWorkUrl: "",
  description: "",
  swornStatement: false,
  goodFaithStatement: false,
  signature: "",
};

export default function DMCAPage() {
  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reportId, setReportId] = useState("");

  const isValid =
    form.reporterName.trim() &&
    form.reporterEmail.trim() &&
    form.reporterRelation.trim() &&
    form.productUrl.trim() &&
    form.description.trim() &&
    form.swornStatement &&
    form.goodFaithStatement &&
    form.signature.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    setLoading(true);
    try {
      const result = await dmcaApi.submitReport({
        reportType: form.reportType,
        reporterName: form.reporterName,
        reporterEmail: form.reporterEmail,
        reporterRelation: form.reporterRelation,
        productUrl: form.productUrl,
        originalWorkUrl: form.originalWorkUrl || undefined,
        description: form.description,
        swornStatement: form.swornStatement,
        goodFaithStatement: form.goodFaithStatement,
        signature: form.signature,
      });
      setReportId(result.id);
      setSubmitted(true);
      toast.success("DMCA takedown request submitted successfully");
    } catch (err: any) {
      toast.error("Failed to submit report", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const update = (key: keyof FormData, value: any) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  if (submitted) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-20">
          <div className="brutal-card brutal-shadow-lg p-10 max-w-lg text-center bg-card">
            <div className="w-16 h-16 bg-digi-mint brutal-border flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 size={32} className="text-primary-foreground" />
            </div>
            <h1 className="font-heading font-black text-3xl mb-3">
              Report Submitted
            </h1>
            <p className="text-muted-foreground leading-relaxed mb-6">
              Thank you for your report. Our Trust &amp; Safety team will review
              your DMCA takedown request within <strong>2-3 business days</strong>.
              You will receive updates at <strong>{form.reporterEmail}</strong>.
            </p>
            <p className="text-xs text-muted-foreground mb-8">
              Reference ID: <span className="font-mono font-bold">{reportId || "DMCA-" + Date.now().toString(36).toUpperCase()}</span>
            </p>
            <div className="flex gap-3 justify-center">
              <Link
                href="/"
                className="brutal-btn bg-primary text-primary-foreground font-bold text-sm"
              >
                Back to Home
              </Link>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setForm(INITIAL_FORM);
                }}
                className="brutal-btn bg-card font-bold text-sm"
              >
                Submit Another
              </button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Hero */}
      <section className="py-16 md:py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="bg-destructive/15 text-destructive brutal-border px-4 py-1 text-sm font-bold mb-6 inline-flex items-center gap-1.5">
            <Shield size={14} />
            COPYRIGHT PROTECTION
          </span>
          <h1 className="font-heading font-black text-4xl md:text-6xl leading-[0.9] mb-5">
            DMCA &{" "}
            <span className="bg-digi-yellow text-primary-foreground px-3 brutal-border brutal-shadow inline-block">
              Copyright
            </span>{" "}
            Policy
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            DigiStore respects intellectual property rights. If you believe your
            copyrighted work has been uploaded without authorization, submit a
            takedown request below.
          </p>
        </div>
      </section>

      {/* Policy Info Cards */}
      <section className="px-4 pb-12">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="brutal-card p-6 bg-card">
            <div className="w-10 h-10 bg-digi-pink/20 brutal-border flex items-center justify-center mb-3">
              <Scale size={20} className="text-digi-pink" />
            </div>
            <h3 className="font-heading font-bold text-sm mb-2">DMCA Compliance</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              DigiStore complies with the Digital Millennium Copyright Act (DMCA).
              We promptly remove infringing content upon receiving valid takedown
              notices.
            </p>
          </div>
          <div className="brutal-card p-6 bg-card">
            <div className="w-10 h-10 bg-digi-yellow/20 brutal-border flex items-center justify-center mb-3">
              <BookOpen size={20} className="text-digi-yellow" />
            </div>
            <h3 className="font-heading font-bold text-sm mb-2">Review Process</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              All reports are reviewed by our Trust &amp; Safety team within 2-3
              business days. The product is taken down during review if the report
              appears valid.
            </p>
          </div>
          <div className="brutal-card p-6 bg-card">
            <div className="w-10 h-10 bg-destructive/15 brutal-border flex items-center justify-center mb-3">
              <Ban size={20} className="text-destructive" />
            </div>
            <h3 className="font-heading font-bold text-sm mb-2">Repeat Offenders</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Creators who repeatedly upload copyrighted material will have their
              accounts permanently suspended and all products removed from the
              platform.
            </p>
          </div>
        </div>
      </section>

      {/* Prohibited Content */}
      <section className="px-4 pb-12">
        <div className="max-w-3xl mx-auto brutal-card bg-card p-6 md:p-8">
          <h2 className="font-heading font-black text-xl mb-4 flex items-center gap-2">
            <AlertTriangle size={20} className="text-destructive" />
            Prohibited Content
          </h2>
          <p className="text-sm text-muted-foreground mb-4">
            The following types of content are strictly prohibited on DigiStore
            and will be removed immediately upon discovery:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              "Pirated books, e-books, or audiobooks",
              "Copyrighted music, beats, or samples",
              "Stolen software, plugins, or source code",
              "Copyrighted design templates or assets",
              "Unauthorized resale of licensed content",
              "Content violating trademark rights",
              "AI-generated content claimed as hand-made",
              "Any material you don't own or have rights to sell",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2">
                <span className="text-destructive font-black text-xs mt-0.5">✕</span>
                <span className="text-sm">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DMCA Form */}
      <section className="px-4 pb-20">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-heading font-black text-2xl md:text-3xl text-center mb-2">
            Submit a Takedown Request
          </h2>
          <p className="text-center text-muted-foreground text-sm mb-8">
            Fill out the form below to report copyrighted content. All fields
            marked with * are required.
          </p>

          <form onSubmit={handleSubmit} className="brutal-card bg-card p-6 md:p-8 space-y-6">
            {/* Report Type */}
            <div>
              <label className="block text-sm font-bold mb-2">
                Report Type *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { key: "dmca", label: "DMCA Takedown" },
                    { key: "copyright", label: "Copyright" },
                    { key: "trademark", label: "Trademark" },
                    { key: "other", label: "Other" },
                  ] as const
                ).map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => update("reportType", key)}
                    className={`brutal-btn text-xs font-bold py-2 transition-colors ${
                      form.reportType === key
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Reporter Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold mb-1.5">
                  Your Full Legal Name *
                </label>
                <input
                  type="text"
                  value={form.reporterName}
                  onChange={(e) => update("reporterName", e.target.value)}
                  placeholder="John Doe"
                  className="w-full brutal-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1.5">
                  Your Email Address *
                </label>
                <input
                  type="email"
                  value={form.reporterEmail}
                  onChange={(e) => update("reporterEmail", e.target.value)}
                  placeholder="john@example.com"
                  className="w-full brutal-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>
            </div>

            {/* Relation to work */}
            <div>
              <label className="block text-sm font-bold mb-1.5">
                Your Relationship to the Copyrighted Work *
              </label>
              <select
                value={form.reporterRelation}
                onChange={(e) => update("reporterRelation", e.target.value)}
                className="w-full brutal-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                required
              >
                <option value="">Select...</option>
                <option value="owner">I am the copyright owner</option>
                <option value="authorized_agent">I am an authorized agent of the copyright owner</option>
                <option value="publisher">I am the publisher / distributor</option>
                <option value="legal_rep">I am a legal representative</option>
              </select>
            </div>

            {/* URLs */}
            <div>
              <label className="block text-sm font-bold mb-1.5">
                URL of the Infringing Product on DigiStore *
              </label>
              <input
                type="url"
                value={form.productUrl}
                onChange={(e) => update("productUrl", e.target.value)}
                placeholder="https://digistore.com/product/username/product-name"
                className="w-full brutal-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-bold mb-1.5">
                URL of Your Original Work (proof of ownership)
              </label>
              <input
                type="url"
                value={form.originalWorkUrl}
                onChange={(e) => update("originalWorkUrl", e.target.value)}
                placeholder="https://amazon.com/your-original-book or your website"
                className="w-full brutal-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-bold mb-1.5">
                Describe the Infringement *
              </label>
              <textarea
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder="Please describe what content was copied, how it infringes on your rights, and any other relevant details..."
                rows={4}
                className="w-full brutal-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-y"
                required
              />
            </div>

            {/* Legal Statements */}
            <div className="brutal-card bg-muted/50 p-4 space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-1.5">
                <FileText size={14} />
                Legal Declarations
              </h3>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.swornStatement}
                  onChange={(e) => update("swornStatement", e.target.checked)}
                  className="mt-1 w-4 h-4 accent-primary"
                  required
                />
                <span className="text-xs text-muted-foreground leading-relaxed">
                  I have a <strong>good faith belief</strong> that the use of the
                  copyrighted material described above is not authorized by the
                  copyright owner, its agent, or the law (e.g., as a fair use). *
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.goodFaithStatement}
                  onChange={(e) =>
                    update("goodFaithStatement", e.target.checked)
                  }
                  className="mt-1 w-4 h-4 accent-primary"
                  required
                />
                <span className="text-xs text-muted-foreground leading-relaxed">
                  I swear, under <strong>penalty of perjury</strong>, that the
                  information in this notification is accurate and that I am the
                  copyright owner or am authorized to act on behalf of the owner
                  of an exclusive right that is allegedly infringed. *
                </span>
              </label>
            </div>

            {/* Electronic Signature */}
            <div>
              <label className="block text-sm font-bold mb-1.5">
                Electronic Signature (type your full name) *
              </label>
              <input
                type="text"
                value={form.signature}
                onChange={(e) => update("signature", e.target.value)}
                placeholder="Type your full legal name as signature"
                className="w-full brutal-border bg-background px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
              <p className="text-xs text-muted-foreground mt-1">
                By typing your name above, you agree that this serves as your
                electronic signature under applicable law.
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={!isValid || loading}
              className={`w-full brutal-btn text-sm font-bold py-3.5 flex items-center justify-center gap-2 transition-colors ${
                isValid && !loading
                  ? "bg-destructive text-destructive-foreground hover:opacity-90"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              }`}
            >
              {loading ? (
                <>
                  <span className="animate-spin">⏳</span>
                  Submitting Report...
                </>
              ) : (
                <>
                  <Send size={16} />
                  Submit DMCA Takedown Request
                </>
              )}
            </button>

            <p className="text-xs text-muted-foreground text-center">
              Filing a false DMCA takedown notice is punishable under Section 512(f)
              of the DMCA. Please ensure all information is accurate before submitting.
            </p>
          </form>
        </div>
      </section>

      <Footer />
    </div>
  );
}
