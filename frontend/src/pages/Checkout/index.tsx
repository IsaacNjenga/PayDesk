import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  CheckCircleFilled,
  CloseCircleFilled,
  PrinterOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import { Button, Card, Descriptions, Form, Input, Spin } from "antd";
import { format } from "date-fns";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import logo from "../../assets/logo.png";
import { api, getApiErrorMessage } from "../../services/api";
import { formatCurrency } from "../../utils/reusables";
import type {
  ApiResponse,
  CheckoutDetails,
  PaymentTransaction,
} from "../../types/payments";

type CheckoutFields = { email: string };
type CheckoutProps = {
  successPage?: boolean;
};

function CheckoutPage() {
  const { code = "" } = useParams();
  const [details, setDetails] = useState<CheckoutDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get<ApiResponse<CheckoutDetails>>(
        `/payments/checkout/${encodeURIComponent(code)}`,
      )
      .then(({ data }) => {
        if (active) setDetails(data.data);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            getApiErrorMessage(requestError, "This checkout link is unavailable."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [code]);

  const startCheckout = async ({ email }: CheckoutFields) => {
    setSubmitting(true);
    setError("");
    try {
      const { data } = await api.post<
        ApiResponse<{ authorizationUrl: string; reference: string }>
      >(`/payments/checkout/${encodeURIComponent(code)}/initialize`, {
        email: email.trim().toLowerCase(),
      });
      window.location.assign(data.data.authorizationUrl);
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          "Paystack could not start checkout. Please try again.",
        ),
      );
      setSubmitting(false);
    }
  };

  return (
    <CheckoutShell>
      {loading ? (
        <Spin size="large" description="Loading payment summary..." />
      ) : error && !details ? (
        <CheckoutMessage
          title="Checkout link unavailable"
          message={error}
          icon={<CloseCircleFilled />}
          status="error"
        />
      ) : details ? (
        <Card className="checkout-card">
          <div className="checkout-merchant">
            <span>Payment request from</span>
            <strong>{details.merchantName}</strong>
          </div>
          <div className="checkout-summary">
            <span>Payment summary</span>
            <h1>{details.title}</h1>
            <strong>
              {formatCurrency(details.expectedAmount, details.currency)}
            </strong>
            <span>Expected amount · {details.currency}</span>
          </div>
          {details.status !== "Active" ? (
            <CheckoutMessage
              title={
                details.status === "Paid"
                  ? "This link has already been paid"
                  : "This payment link has expired"
              }
              message="Contact the merchant if you need a new payment link."
              icon={<CloseCircleFilled />}
              status="error"
            />
          ) : (
            <Form
              layout="vertical"
              requiredMark={false}
              onFinish={startCheckout}
              className="checkout-form"
            >
              <Form.Item
                label="Email for your Paystack receipt"
                name="email"
                rules={[
                  { required: true, message: "Enter your email address." },
                  { type: "email", message: "Enter a valid email address." },
                ]}
              >
                <Input
                  size="large"
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </Form.Item>
              {error && <div className="checkout-error">{error}</div>}
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                block
                loading={submitting}
              >
                Continue to Paystack
              </Button>
            </Form>
          )}
          <div className="checkout-security">
            <SafetyCertificateOutlined />
            <span>Secure payment processing by Paystack</span>
          </div>
        </Card>
      ) : null}
    </CheckoutShell>
  );
}

function CheckoutResultPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const reference = searchParams.get("reference") ?? "";
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState("Confirming your payment with Paystack…");
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!reference) {
      navigate("/checkout/failure/missing-reference", { replace: true });
      return;
    }

    let active = true;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    api
      .post<ApiResponse<PaymentTransaction>>(
        `/payments/checkout/verify/${encodeURIComponent(reference)}`,
      )
      .then(({ data }) => {
        if (!active) return;
        if (data.data.status === "Successful") {
          navigate(
            `/checkout/success/${encodeURIComponent(reference)}`,
            { replace: true },
          );
          return;
        }
        if (data.data.status === "Failed" || data.data.status === "Review") {
          navigate(
            `/checkout/failure/${encodeURIComponent(reference)}`,
            { replace: true },
          );
          return;
        }
        setMessage("Paystack is still confirming the payment.");
        if (attempt < 4) {
          retryTimer = setTimeout(() => {
            if (active) {
              setChecking(true);
              setAttempt((current) => current + 1);
            }
          }, 2500);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setMessage(
            getApiErrorMessage(
              requestError,
              "We could not confirm the payment yet. You can try again.",
            ),
          );
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [attempt, navigate, reference]);

  return (
    <CheckoutShell>
      <Card className="checkout-card checkout-result-card">
        <Spin spinning={checking} size="large">
          <div className="checkout-result-icon">
            <SafetyCertificateOutlined />
          </div>
          <h1>Verifying your payment</h1>
          <p>{message}</p>
          {reference && (
            <div className="checkout-reference">
              Reference <strong>{reference}</strong>
            </div>
          )}
          {!checking && (
            <Button
              type="primary"
              onClick={() => {
                setChecking(true);
                setAttempt((current) => current + 1);
              }}
            >
              Check again
            </Button>
          )}
        </Spin>
      </Card>
    </CheckoutShell>
  );
}

function PaymentReceiptPage({ successPage = false }: CheckoutProps) {
  const { reference: routeReference = "" } = useParams();
  const reference = routeReference;
  const [transaction, setTransaction] = useState<PaymentTransaction | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get<ApiResponse<PaymentTransaction>>(
        `/payments/receipt/${encodeURIComponent(reference)}`,
      )
      .then(({ data }) => {
        if (active) setTransaction(data.data);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            getApiErrorMessage(
              requestError,
              "A verified receipt could not be found.",
            ),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reference]);

  return (
    <CheckoutShell>
      {loading ? (
        <Spin size="large" description="Loading receipt..." />
      ) : error || !transaction ? (
        <CheckoutMessage
          title="Receipt unavailable"
          message={error || "This payment has not been verified as successful."}
          icon={<CloseCircleFilled />}
          status="error"
        />
      ) : (
        <Card className="checkout-card receipt-card">
          <div className="receipt-success">
            <CheckCircleFilled />
            <div>
              <h1>{successPage ? "Payment successful" : "Payment receipt"}</h1>
              <p>Your payment was verified by Paystack.</p>
            </div>
          </div>
          <div className="receipt-amount">
            <span>Amount paid</span>
            <strong style={{color:'green'}}>
              {formatCurrency(
                transaction.actualAmount ?? transaction.expectedAmount,
                transaction.actualCurrency ?? transaction.currency,
              )}
            </strong>
          </div>
          <Descriptions bordered column={1} className="receipt-descriptions">
            <Descriptions.Item label="Payment description">
              {transaction.description}
            </Descriptions.Item>
            <Descriptions.Item label="Reference">
              {transaction.reference}
            </Descriptions.Item>
            <Descriptions.Item label="Expected amount">
              {formatCurrency(
                transaction.expectedAmount,
                transaction.currency,
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Actual amount">
              {transaction.actualAmount === null
                ? "—"
                : formatCurrency(
                    transaction.actualAmount,
                    transaction.actualCurrency ?? transaction.currency,
                  )}
            </Descriptions.Item>
            <Descriptions.Item label="Currency">
              {transaction.actualCurrency ?? transaction.currency}
            </Descriptions.Item>
            <Descriptions.Item label="Payment method">
              {transaction.paymentMethod ?? "—"}
            </Descriptions.Item>
            <Descriptions.Item label="Date of payment">
              {transaction.dateOfPayment
                ? format(
                    new Date(transaction.dateOfPayment),
                    "MMM d, yyyy, p",
                  )
                : "—"}
            </Descriptions.Item>
            {transaction.receiptNumber && (
              <Descriptions.Item label="Paystack receipt number">
                {transaction.receiptNumber}
              </Descriptions.Item>
            )}
          </Descriptions>
          <div className="receipt-actions">
            <Button
              type="primary"
              icon={<PrinterOutlined />}
              onClick={() => window.print()}
            >
              Print receipt
            </Button>
          </div>
        </Card>
      )}
    </CheckoutShell>
  );
}

function PaymentFailurePage() {
  const { reference = "" } = useParams();
  return (
    <CheckoutShell>
      <CheckoutMessage
        title="Payment not completed"
        message="Paystack did not verify a successful payment. If you were charged, keep the reference and contact the merchant."
        icon={<CloseCircleFilled />}
        status="error"
        reference={reference}
      />
    </CheckoutShell>
  );
}

function CheckoutShell({ children }: { children: ReactNode }) {
  return (
    <main className="checkout-page">
      <div className="checkout-brand">
        <img src={logo} alt="" />
        <span>PayDesk</span>
      </div>
      {children}
    </main>
  );
}

function CheckoutMessage({
  title,
  message,
  icon,
  status,
  reference,
}: {
  title: string;
  message: string;
  icon: ReactNode;
  status: "success" | "error";
  reference?: string;
}) {
  return (
    <Card className="checkout-card checkout-message-card">
      <div className={`checkout-message-icon ${status}`}>{icon}</div>
      <h1>{title}</h1>
      <p>{message}</p>
      {reference && (
        <div className="checkout-reference">
          Reference <strong>{reference}</strong>
        </div>
      )}
    </Card>
  );
}

export {
  CheckoutPage,
  CheckoutResultPage,
  PaymentFailurePage,
  PaymentReceiptPage,
};
