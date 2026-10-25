"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  ArrowLeft, ShoppingCart, Share2, Loader2, Star,
  Check, Monitor, Lock, Unlock, Crown, Repeat, Sparkles, ShieldCheck, Download
} from "lucide-react";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import SmartRecommendations from "@/components/smart-recommendations";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import { usePublicProduct, useMembershipAccess } from "@/hooks/api-hooks";
import { CATEGORY_COLORS } from "@/lib/mock-data";
import {
  checkoutApi, discountsApi, reviewsApi, membershipApi, type ProductVariant, type ProductReview,
  type DiscountValidation,
} from "@/lib/api";
import { authClient } from "@repo/auth/client";
import { toast } from "sonner";

// ─── Star Rating ─────────────────────────────────────────────────────────────

function StarRatingDisplay({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={size}
          className={s <= Math.round(rating) ? "fill-digi-yellow text-digi-yellow" : "fill-muted text-muted"}
        />
      ))}
      <span className="text-xs font-semibold ml-1">{rating.toFixed(1)}</span>
    </div>
  );
}

function StarRatingInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          onMouseEnter={() => setHovered(s)}
          onMouseLeave={() => setHovered(0)}
        >
          <Star
            size={24}
            className={(hovered || value) >= s ? "fill-digi-yellow text-digi-yellow" : "fill-muted text-muted"}
          />
        </button>
      ))}
    </div>
  );
}

// ─── Payment Provider Picker ──────────────────────────────────────────────────

type PaymentProvider = "polar" | "razorpay";

function PaymentProviderPicker({
  value,
  onChange,
}: {
  value: PaymentProvider;
  onChange: (v: PaymentProvider) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 mb-4">
      {(["polar", "razorpay"] as PaymentProvider[]).map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          className={`flex flex-col items-center gap-1 p-3 brutal-border text-sm font-semibold transition-all ${
            value === p ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"
          }`}
        >
          <span className="text-lg">{p === "polar" ? "🌍" : "🇮🇳"}</span>
          <span>{p === "polar" ? "Polar" : "Razorpay"}</span>
          <span className={`text-[10px] font-normal ${value === p ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
            {p === "polar" ? "International Card (₹)" : "India / UPI (₹)"}
          </span>
        </button>
      ))}
    </div>
  );
}

// ─── Razorpay Script Loader ──────────────────────────────────────────────────

function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window !== "undefined" && (window as any).Razorpay) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Razorpay SDK. Please check your internet connection."));
    document.head.appendChild(script);
  });
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const username = params.username as string;
  const slug = params.slug as string;

  const { data: product, loading, error } = usePublicProduct(username, slug);
  const { data: session } = authClient.useSession();

  // Checkout state
  const [provider, setProvider] = useState<PaymentProvider>("polar");
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [discountInfo, setDiscountInfo] = useState<DiscountValidation | null>(null);
  const [validatingCode, setValidatingCode] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  // Membership state & access check
  const { data: accessData, refetch: refetchAccess } = useMembershipAccess(product?.id || "");
  const isMember = Boolean(accessData?.hasAccess);
  const userMembership = accessData?.membership;
  const [subscribing, setSubscribing] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewContent, setReviewContent] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Load reviews
  useEffect(() => {
    if (product?.id) {
      reviewsApi.getForProduct(product.id, { limit: 10 }).then((r) => setReviews(r.data ?? []));
    }
  }, [product?.id]);

  // Default custom amount for Pay What You Want
  useEffect(() => {
    if (product?.isPayWhatYouWant && !customAmount) {
      const defaultCents = product.suggestedPriceCents || product.minPriceCents || 0;
      setCustomAmount(String(Math.round(defaultCents / 100)));
    }
  }, [product, customAmount]);

  const formatPriceForProvider = (cents: number, cur: string = "inr") => {
    if (cents === 0) return "Free";
    return `₹${(cents / 100).toLocaleString("en-IN")}`;
  };

  const validateDiscount = async () => {
    if (!discountCode.trim() || !product) return;
    setValidatingCode(true);
    try {
      const info = await discountsApi.validate(discountCode.trim(), product.id);
      setDiscountInfo(info);
      const saved = info.savingsCents;
      const discountLabel = info.discount.type === "percentage"
        ? `${info.discount.value}% off`
        : `₹${Math.round(saved / 100).toLocaleString("en-IN")} off`;
      toast.success(`Discount applied: ${discountLabel}`);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Invalid code";
      toast.error(msg);
      setDiscountInfo(null);
    } finally {
      setValidatingCode(false);
    }
  };

  const handleBuy = async () => {
    if (!product) return;
    if (!session?.user) {
      toast.info("Please sign in or create an account to purchase this product", {
        description: "An account is required so you can access your purchases and downloads.",
      });
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setCheckingOut(true);

    try {
      const variantId = selectedVariant?.id;
      let customAmountCents: number | undefined;
      if (product.isPayWhatYouWant) {
        const enteredVal = parseFloat(customAmount || "0");
        if (!isNaN(enteredVal) && enteredVal > 0) {
          if (provider === "razorpay") {
            customAmountCents = Math.round((enteredVal / 85) * 100);
          } else {
            customAmountCents = Math.round(enteredVal * 100);
          }
        } else {
          customAmountCents = product.suggestedPriceCents || product.minPriceCents || product.priceCents;
        }
      }

      // Determine effective price (including any applied discount)
      const effectivePrice = discountInfo
        ? discountInfo.discountedPriceCents
        : (customAmountCents ?? (selectedVariant?.priceCents ?? product.priceCents));

      // ── Free products → direct purchase (no gateway needed) ─────────────
      if (effectivePrice === 0) {
        const result = await checkoutApi.directPurchase({
          productId: product.id,
          variantId,
          discountCode: discountCode || undefined,
          customAmountCents,
          provider,
        });
        toast.success("Purchase successful!");
        router.push(result.redirectUrl || `/purchase/${result.orderId}`);
        return;
      }

      // ── Polar checkout (international cards) ────────────────────────────
      if (provider === "polar") {
        const polarCheckout = await checkoutApi.createPolarSession({
          productId: product.id,
          variantId,
          discountCode: discountCode || undefined,
          customAmountCents,
        });

        // Redirect to Polar hosted checkout page
        if (polarCheckout.sessionUrl.startsWith("http")) {
          window.location.href = polarCheckout.sessionUrl;
        } else {
          router.push(polarCheckout.sessionUrl);
        }
        return;
      }

      // ── Razorpay checkout (India / UPI) ─────────────────────────────────
      if (provider === "razorpay") {
        const rzpOrder = await checkoutApi.createRazorpayOrder({
          productId: product.id,
          variantId,
          discountCode: discountCode || undefined,
          customAmountCents,
        });

        // Load Razorpay checkout.js SDK
        await loadRazorpayScript();

        // Open the Razorpay payment modal
        const rzpOptions: Record<string, unknown> = {
          key: rzpOrder.keyId,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency,
          name: "DigiStore",
          description: rzpOrder.productDescription || rzpOrder.productName,
          image: rzpOrder.thumbnailUrl || undefined,
          order_id: rzpOrder.orderId,
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              const verified = await checkoutApi.verifyRazorpay({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });
              toast.success("Payment successful!");
              router.push(`/purchase/${verified.orderId}`);
            } catch (err: unknown) {
              const msg = err instanceof Error ? err.message : "Payment verification failed";
              toast.error("Payment verification failed", { description: msg });
            } finally {
              setCheckingOut(false);
            }
          },
          modal: {
            ondismiss: () => {
              setCheckingOut(false);
            },
          },
          prefill: {
            email: session?.user?.email || "",
            name: session?.user?.name || "",
            contact: "",
            method: "upi",
            "vpa": "",
          },
          config: {
            display: {
              blocks: {
                banks: { name: "Pay via UPI ID", instruments: [{ method: "upi", flows: ["vpa"] }] },
                card: { name: "Pay via Card", instruments: [{ method: "card" }] },
                nb: { name: "Pay via Netbanking", instruments: [{ method: "netbanking" }] },
              },
              sequence: ["block.banks", "block.card", "block.nb"],
              preferences: { show_default_blocks: false },
            },
          },
          theme: {
            color: "#000000",
          },
        };

        const rzp = new (window as any).Razorpay(rzpOptions);
        rzp.on("payment.failed", (response: any) => {
          toast.error("Payment failed", {
            description: response.error?.description || "Please try again",
          });
          setCheckingOut(false);
        });
        rzp.open();
        return; // checkingOut state is managed by Razorpay callbacks
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Checkout failed";
      toast.error("Checkout failed", { description: msg });
      setCheckingOut(false);
    }
  };

  const handleSubscribe = async () => {
    if (!product) return;
    if (!session?.user) {
      toast.info("Please sign in to subscribe to this membership");
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setSubscribing(true);
    try {
      const res = await membershipApi.subscribe(
        product.id,
        (product.recurrence as any) || "monthly"
      );
      toast.success("Subscribed successfully! Welcome to the membership.", {
        description: `Order #${res.orderId.slice(0, 8)} created. Member perks unlocked!`,
      });
      refetchAccess();
      router.push(`/purchase/${res.orderId}`);
    } catch (e: any) {
      toast.error("Subscription failed", { description: e.message });
    } finally {
      setSubscribing(false);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: product?.name, url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    }
  };

  const handleReview = async (orderId: string) => {
    if (!product || reviewRating === 0) return;
    setSubmittingReview(true);
    try {
      const r = await reviewsApi.create({
        productId: product.id,
        orderId,
        rating: reviewRating,
        content: reviewContent || undefined,
      });
      setReviews((prev) => [r, ...prev]);
      setReviewContent("");
      toast.success("Review submitted!");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Review failed";
      toast.error("Review failed", { description: msg });
    } finally {
      setSubmittingReview(false);
    }
  };

  // ─── Loading / Error ──────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 size={40} className="animate-spin text-muted-foreground" />
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="font-heading font-black text-4xl mb-4">Product not found</h1>
            <p className="text-muted-foreground mb-6">{error}</p>
            <Link href="/discover" className="brutal-btn bg-primary text-primary-foreground inline-flex items-center gap-2">
              <ArrowLeft size={16} /> Back to Discover
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const category = product.category || "other";
  const colorClass = CATEGORY_COLORS[category] || "bg-digi-pink";

  // Effective price after discount
  // Backend returns discountedPriceCents based on the base product price (not variant)
  const displayPriceCents = discountInfo
    ? discountInfo.discountedPriceCents
    : selectedVariant
      ? selectedVariant.priceCents
      : product.priceCents;

  const displayPrice = product.isPayWhatYouWant
    ? "Pay what you want"
    : formatPriceForProvider(displayPriceCents, product.currency);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6 flex-wrap">
          <Link href="/discover" className="hover:text-foreground transition-colors">Discover</Link>
          <span>/</span>
          <span className="capitalize">{category}</span>
          <span>/</span>
          <span className="text-foreground font-medium truncate">{product.name}</span>
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Left — Cover + Description + Reviews */}
          <div className="lg:col-span-3">
            {/* Thumbnail */}
            <div className={`aspect-[16/10] ${colorClass} brutal-border brutal-shadow-lg flex items-center justify-center mb-6 relative overflow-hidden`}>
              {product.thumbnailUrl || product.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.thumbnailUrl || product.coverUrl || ""} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <span className="font-heading font-black text-8xl text-foreground/20 select-none">
                  {product.name.charAt(0)}
                </span>
              )}
            </div>

            {/* Description */}
            <div className="brutal-card p-8">
              <h2 className="font-heading font-bold text-xl mb-4">Description</h2>
              {product.summary && <p className="font-semibold text-foreground mb-4 leading-relaxed">{product.summary}</p>}
              <MarkdownRenderer content={product.description} />
              {product.fileCount > 0 && (
                <div className="mt-6 p-4 bg-muted/50 brutal-border">
                  <p className="text-sm font-semibold">📦 {product.fileCount} file{product.fileCount !== 1 ? "s" : ""} included</p>
                </div>
              )}
              {product.tags && product.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-6">
                  {product.tags.map((tag) => (
                    <span key={tag} className="bg-muted px-3 py-1 text-xs font-semibold brutal-border">#{tag}</span>
                  ))}
                </div>
              )}
            </div>

            {/* Variants */}
            {product.variants && product.variants.length > 0 && (
              <div className="brutal-card p-8 mt-6">
                <h2 className="font-heading font-bold text-xl mb-4">Choose a Plan</h2>
                <div className="space-y-3">
                  {/* Default option */}
                  <button
                    type="button"
                    onClick={() => setSelectedVariant(null)}
                    className={`w-full flex items-center justify-between p-4 brutal-border text-left ${!selectedVariant ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                  >
                    <div>
                      <p className="font-semibold text-sm">Basic</p>
                      <p className="text-xs opacity-70">Standard access</p>
                    </div>
                    <span className="font-bold text-sm">{formatPriceForProvider(product.priceCents, product.currency)}</span>
                  </button>
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariant(v)}
                      className={`w-full flex items-center justify-between p-4 brutal-border text-left ${selectedVariant?.id === v.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                    >
                      <div>
                        <p className="font-semibold text-sm">{v.name}</p>
                        {v.description && <p className="text-xs opacity-70">{v.description}</p>}
                      </div>
                      <span className="font-bold text-sm">{formatPriceForProvider(v.priceCents, product.currency)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Member-Only Gated Content Section (For Membership Products) */}
            {product.productType === "membership" && (
              <div id="member-lounge" className="brutal-card p-8 mt-6 scroll-mt-28">
                {isMember ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-4 border-b-2 border-border">
                      <div className="flex items-center gap-2.5">
                        <Crown className="text-amber-500" size={24} />
                        <div>
                          <h2 className="font-heading font-black text-xl text-foreground">
                            Patron Member Lounge
                          </h2>
                          <p className="text-xs text-muted-foreground">
                            Exclusive perks, member archives, and patron community
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-3 py-1 brutal-border flex items-center gap-1.5">
                        <ShieldCheck size={14} /> VIP Access Active
                      </span>
                    </div>

                    <div className="p-4 brutal-border bg-muted/40 space-y-2 text-sm">
                      <p className="font-semibold text-foreground flex items-center gap-2">
                        <Sparkles size={16} className="text-primary" />
                        Exclusive Member Broadcast
                      </p>
                      <p className="text-muted-foreground leading-relaxed text-xs">
                        Welcome to the inner circle! As an active subscriber, you have ongoing access to all creator source files, private Discord/Slack community invitations, live Q&amp;A sessions, and early-access builds.
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3 pt-2">
                      <div className="p-4 brutal-border bg-card">
                        <p className="text-xs font-bold uppercase text-muted-foreground mb-1">
                          Billing Cycle
                        </p>
                        <p className="font-heading font-bold text-base">
                          {product.recurrence ? product.recurrence.toUpperCase() : "MONTHLY"}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Status: Active subscription
                        </p>
                      </div>

                      <div className="p-4 brutal-border bg-card">
                        <p className="text-xs font-bold uppercase text-muted-foreground mb-1">
                          Next Renewal Date
                        </p>
                        <p className="font-heading font-bold text-base">
                          {userMembership?.currentPeriodEnd
                            ? new Date(userMembership.currentPeriodEnd).toLocaleDateString()
                            : "Active"}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Automatic recurring renewal
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <div className="w-14 h-14 bg-amber-500/20 text-amber-500 mx-auto rounded-full flex items-center justify-center mb-4 brutal-border">
                      <Lock size={28} />
                    </div>
                    <h2 className="font-heading font-black text-2xl mb-2">
                      Members-Only Gated Content
                    </h2>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
                      This content and perks are locked for non-members. Subscribe to this tier to gain instant VIP access to exclusive files, monthly updates, and creator perks.
                    </p>
                    <button
                      onClick={handleSubscribe}
                      disabled={subscribing}
                      className="brutal-btn bg-primary text-primary-foreground text-sm font-bold inline-flex items-center gap-2 py-3 px-6 disabled:opacity-60"
                    >
                      {subscribing ? <Loader2 size={16} className="animate-spin" /> : <Unlock size={16} />}
                      Subscribe to Unlock Access
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Reviews */}
            <div className="brutal-card p-8 mt-6">
              <h2 className="font-heading font-bold text-xl mb-6">
                Reviews ({product.reviewCount})
              </h2>

              {reviews.length === 0 && (
                <p className="text-muted-foreground text-sm mb-6">No reviews yet. Be the first!</p>
              )}

              <div className="space-y-6 mb-8">
                {reviews.map((review) => (
                  <div key={review.id} className="pb-6 border-b-2 border-border last:border-0 last:pb-0">
                    <div className="flex items-center gap-3 mb-2">
                      {review.customer.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={review.customer.image} alt={review.customer.name} className="w-8 h-8 rounded-full brutal-border" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-primary brutal-border flex items-center justify-center">
                          <span className="text-xs text-primary-foreground font-bold">{review.customer.name.charAt(0)}</span>
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-sm">{review.customer.name}</p>
                        <StarRatingDisplay rating={review.rating} size={12} />
                      </div>
                    </div>
                    {review.content && <p className="text-muted-foreground text-sm">{review.content}</p>}
                  </div>
                ))}
              </div>

              {/* Write a review (requires login + orderId — simplified: show for logged in users) */}
              {session?.user && (
                <div className="bg-muted/40 brutal-border p-5">
                  <h3 className="font-bold text-sm mb-3">Write a Review</h3>
                  <StarRatingInput value={reviewRating} onChange={setReviewRating} />
                  <textarea
                    value={reviewContent}
                    onChange={(e) => setReviewContent(e.target.value)}
                    placeholder="Share your experience with this product…"
                    className="w-full mt-3 px-4 py-3 brutal-border bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground mt-2 mb-3">
                    Note: You need an order ID to submit a verified review. Enter it below.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      id="review-order-id"
                      placeholder="Order ID (from your purchase)"
                      className="flex-1 px-3 py-2 brutal-border bg-background text-sm focus:outline-none"
                    />
                    <button
                      onClick={() => {
                        const orderId = (document.getElementById("review-order-id") as HTMLInputElement)?.value;
                        if (!orderId) { toast.error("Enter an Order ID"); return; }
                        handleReview(orderId);
                      }}
                      disabled={submittingReview}
                      className="brutal-btn bg-primary text-primary-foreground text-sm font-bold disabled:opacity-60"
                    >
                      {submittingReview ? <Loader2 size={14} className="animate-spin" /> : "Submit"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right — Purchase Card */}
          <div className="lg:col-span-2">
            <div className="sticky top-24 space-y-6">
              <div className="brutal-card p-6">
                <h1 className="font-heading font-black text-2xl mb-2">{product.name}</h1>

                {product.ratingAvg > 0 && (
                  <div className="flex items-center gap-3 mb-4">
                    <StarRatingDisplay rating={product.ratingAvg} />
                    <span className="text-sm text-muted-foreground">({product.reviewCount} reviews)</span>
                  </div>
                )}

                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4 flex-wrap">
                  <span>{product.salesCount.toLocaleString()} sales</span>
                  <span>•</span>
                  <span className="capitalize">{category}</span>
                </div>

                {/* Price */}
                <div className="bg-digi-yellow text-black brutal-border p-4 mb-4 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <span className="font-heading font-black text-3xl text-black">{displayPrice}</span>
                    {product.productType === "membership" && (
                      <span className="text-sm font-bold text-black/80 uppercase">
                        /{product.recurrence || "month"}
                      </span>
                    )}
                  </div>
                  {product.productType === "membership" && (
                    <p className="text-xs mt-1 font-bold text-black/80 flex items-center justify-center gap-1">
                      <Repeat size={12} /> Recurring Subscription
                    </p>
                  )}
                  {discountInfo && (
                    <p className="text-xs mt-1 line-through text-black/70">
                      {formatPriceForProvider(discountInfo.originalPriceCents, product.currency)}
                    </p>
                  )}
                  {product.isPayWhatYouWant && product.minPriceCents > 0 && (
                    <p className="text-xs mt-1 text-black/80 font-medium">
                      Minimum: {formatPriceForProvider(product.minPriceCents, product.currency)}
                    </p>
                  )}
                </div>

                {/* PWYW Input */}
                {product.isPayWhatYouWant && (
                  <div className="mb-4">
                    <label className="text-xs font-bold block mb-1">Your price</label>
                    <div className="flex items-center brutal-border">
                      <span className="px-3 py-3 text-sm font-bold border-r-2 border-border bg-muted">
                        ₹
                      </span>
                      <input
                        type="number"
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value)}
                        placeholder={`${((product.suggestedPriceCents || product.minPriceCents || 0) / 100)}`}
                        min={(product.minPriceCents || 0) / 100}
                        step="1"
                        className="flex-1 px-3 py-3 bg-background text-sm focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Discount Code */}
                <div className="mb-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={discountCode}
                      onChange={(e) => { setDiscountCode(e.target.value.toUpperCase()); setDiscountInfo(null); }}
                      placeholder="Discount code"
                      className="flex-1 px-3 py-2.5 brutal-border bg-background text-sm font-mono uppercase focus:outline-none"
                    />
                    <button
                      onClick={validateDiscount}
                      disabled={validatingCode || !discountCode}
                      className="brutal-btn bg-card text-xs font-bold disabled:opacity-60"
                    >
                      {validatingCode ? <Loader2 size={12} className="animate-spin" /> : "Apply"}
                    </button>
                  </div>
                  {discountInfo && (
                    <p className="text-xs text-green-600 dark:text-green-400 mt-1 flex items-center gap-1">
                      <Check size={12} /> {discountInfo.discount.type === "percentage" ? `${discountInfo.discount.value}% off` : `₹${Math.round(discountInfo.savingsCents / 100).toLocaleString("en-IN")} off`} applied!
                    </p>
                  )}
                </div>

                {/* Payment Provider Toggle */}
                {product.productType !== "membership" && (
                  <>
                    <p className="text-xs font-bold mb-2 text-muted-foreground uppercase tracking-wider">Pay with</p>
                    <PaymentProviderPicker value={provider} onChange={setProvider} />
                  </>
                )}

                {/* Buy / Subscribe Action */}
                {product.productType === "membership" ? (
                  isMember ? (
                    <div className="space-y-2 mb-3">
                      <div className="p-3 brutal-border bg-emerald-500/15 text-center">
                        <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1.5">
                          <Crown size={14} /> ACTIVE MEMBER ACCESS
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Renews: {userMembership?.currentPeriodEnd ? new Date(userMembership.currentPeriodEnd).toLocaleDateString() : "Active"}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          const el = document.getElementById("member-lounge");
                          el?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="w-full brutal-btn bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold py-3.5 flex items-center justify-center gap-2"
                      >
                        <Sparkles size={16} /> Open Member Lounge
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={handleSubscribe}
                      disabled={subscribing}
                      className="w-full brutal-btn bg-primary text-primary-foreground text-base font-bold py-4 flex items-center justify-center gap-2 mb-3 disabled:opacity-70"
                    >
                      {subscribing ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Crown size={18} />
                      )}
                      {subscribing
                        ? "Subscribing…"
                        : `Subscribe (${displayPrice}/${product.recurrence || "mo"})`}
                    </button>
                  )
                ) : (
                  <button
                    onClick={handleBuy}
                    disabled={checkingOut}
                    className="w-full brutal-btn bg-primary text-primary-foreground text-lg font-bold py-4 flex items-center justify-center gap-2 mb-3 disabled:opacity-70"
                  >
                    {checkingOut ? (
                      <Loader2 size={20} className="animate-spin" />
                    ) : !session?.user ? (
                      <Lock size={20} />
                    ) : (
                      <ShoppingCart size={20} />
                    )}
                    {checkingOut
                      ? "Processing…"
                      : !session?.user
                        ? "Sign in to Buy"
                        : (product.callToAction || "Buy Now")}
                  </button>
                )}

                <button
                  onClick={handleShare}
                  className="w-full brutal-btn bg-card text-foreground text-sm font-semibold py-3 flex items-center justify-center gap-2"
                >
                  <Share2 size={16} /> Share
                </button>

                <p className="text-[10px] text-muted-foreground text-center mt-3">
                  {provider === "polar" ? "🌍 Instant card checkout (₹)" : "🇮🇳 Instant India / UPI checkout (₹)"}
                </p>
              </div>

              {/* System Requirements */}
              {product.systemRequirements && (
                <div className="brutal-card p-6">
                  <h3 className="font-heading font-bold text-sm mb-3 flex items-center gap-2">
                    <Monitor size={16} /> System Requirements
                  </h3>
                  <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                    {product.systemRequirements}
                  </p>
                </div>
              )}

              {/* Creator Card */}
              {product.creator && (
                <div className="brutal-card p-6">
                  <div className="flex items-center gap-3 mb-3">
                    {product.creator.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={product.creator.image} alt={product.creator.name} className="w-12 h-12 rounded-full brutal-border" />
                    ) : (
                      <div
                        className="w-12 h-12 rounded-full brutal-border flex items-center justify-center"
                        style={{ backgroundColor: product.creator.accentColor || "#FF90E8" }}
                      >
                        <span className="text-lg text-white font-black">{product.creator.name.charAt(0)}</span>
                      </div>
                    )}
                    <div>
                      <p className="font-bold">{product.creator.name}</p>
                      {product.creator.username && (
                        <p className="text-xs text-muted-foreground">@{product.creator.username}</p>
                      )}
                    </div>
                  </div>
                  {product.creator.username && (
                    <Link
                      href={`/creator/${product.creator.username}`}
                      className="block mt-4 text-center brutal-btn bg-card text-sm font-semibold"
                    >
                      View Profile
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recommendations */}
        <SmartRecommendations currentProductId={product.id} />
      </div>

      <Footer />
    </div>
  );
}
