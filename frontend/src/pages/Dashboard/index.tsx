import { useEffect, useState } from "react";
import {
  ArrowDownOutlined,
  ArrowRightOutlined,
  ArrowUpOutlined,
  CheckCircleOutlined,
  LinkOutlined,
  PlusOutlined,
  SearchOutlined,
  ShoppingOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { Button, Card, Empty, Table, Tag, type TableColumnsType } from "antd";
import { format, subDays } from "date-fns";
import { Link } from "react-router-dom";
import CreatePaymentLinkDrawer from "../../components/CreatePaymentLinkDrawer";
import { useAuth } from "../../contexts/authContext";
import { useNotification } from "../../contexts/notificationContext";
import { api, getApiErrorMessage } from "../../services/api";
import { formatCurrency } from "../../utils/reusables";
import type {
  ApiResponse,
  PaymentLink,
  PaymentTransaction,
  TransactionStatus,
} from "../../types/payments";

function Dashboard() {
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [links, setLinks] = useState<PaymentLink[]>([]);
  const [requestOpen, setRequestOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const notify = useNotification();

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      const [transactionResult, linkResult] = await Promise.allSettled([
        api.get<ApiResponse<PaymentTransaction[]>>("/transactions"),
        api.get<ApiResponse<PaymentLink[]>>("/payments"),
      ]);

      if (!active) return;
      if (transactionResult.status === "fulfilled") {
        setTransactions(transactionResult.value.data.data);
      } else {
        notify(
          "error",
          getApiErrorMessage(
            transactionResult.reason,
            "Could not load recent transactions.",
          ),
          "Transactions unavailable",
        );
      }
      if (linkResult.status === "fulfilled") {
        setLinks(linkResult.value.data.data);
      } else {
        notify(
          "error",
          getApiErrorMessage(
            linkResult.reason,
            "Could not load payment links.",
          ),
          "Payment links unavailable",
        );
      }
      setLoading(false);
    };

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [notify]);

  const successfulTransactions = transactions.filter(
    (transaction) => transaction.status === "Successful",
  );
  const totalCollected = successfulTransactions.reduce(
    (total, transaction) => total + (transaction.actualAmount ?? 0),
    0,
  );
  const pendingTransactions = transactions.filter(
    (transaction) => transaction.status === "Pending",
  );
  const pendingAmount = pendingTransactions.reduce(
    (total, transaction) => total + transaction.expectedAmount,
    0,
  );
  const activeLinks = links.filter((link) => link.status === "Active").length;
  const pendingWeek = transactions.filter((transaction) => {
    if (transaction.status !== "Successful" || !transaction.dateOfPayment) {
      return false;
    }
    return (
      new Date(transaction.dateOfPayment).getTime() >=
      subDays(new Date(), 7).getTime()
    );
  });
  const weeklyRevenue = pendingWeek.reduce(
    (total, transaction) => total + (transaction.actualAmount ?? 0),
    0,
  );
  const chartDays = Array.from({ length: 7 }, (_, index) =>
    subDays(new Date(), 6 - index),
  );
  const chartValues = chartDays.map((day) =>
    transactions
      .filter(
        (transaction) =>
          transaction.status === "Successful" &&
          transaction.dateOfPayment &&
          format(new Date(transaction.dateOfPayment), "yyyy-MM-dd") ===
            format(day, "yyyy-MM-dd"),
      )
      .reduce(
        (total, transaction) => total + (transaction.actualAmount ?? 0),
        0,
      ),
  );
  const chartMax = Math.max(...chartValues, 1);
  const chartPoints = chartValues.map((value, index) => {
    const x = (index / Math.max(chartValues.length - 1, 1)) * 720;
    const y = 160 - (value / chartMax) * 140;
    return `${x},${y}`;
  });
  const chartLine = chartPoints
    .map((point, index) => `${index === 0 ? "M" : "L"}${point}`)
    .join(" ");
  const merchantName =
    user?.username?.split(" ")[0] || user?.businessName || "there";
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const columns: TableColumnsType<PaymentTransaction> = [
    {
      title: "Payment",
      dataIndex: "description",
      key: "description",
      ellipsis:true,
      render: (description: string, transaction) => (
        <div className="workspace-primary-cell">
          <strong>{description}</strong>
          <span>{transaction.reference}</span>
        </div>
      ),
    },
    {
      title: "Date of payment",
      dataIndex: "dateOfPayment",
      key: "dateOfPayment",
      render: (dateOfPayment: string | null) =>
        dateOfPayment
          ? format(new Date(dateOfPayment), "MMM d, yyyy, p")
          : "Awaiting verification",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: TransactionStatus) => (
        <TransactionStatusTag status={status} />
      ),
    },
    {
      title: "Expected amount",
      dataIndex: "expectedAmount",
      key: "expectedAmount",
      render: (amount: number, transaction) => (
        <strong className="workspace-amount">
          {formatCurrency(amount, transaction.currency)}
        </strong>
      ),
    },
    {
      title: "Actual amount",
      dataIndex: "actualAmount",
      key: "actualAmount",
      render: (amount: number | null, transaction) =>
        amount === null ? (
          <span className="workspace-muted-cell">—</span>
        ) : (
          <strong className="workspace-amount">
            {formatCurrency(
              amount,
              transaction.actualCurrency ?? transaction.currency,
            )}
          </strong>
        ),
    },
  ];

  return (
    <div className="dashboard-page" id="overview">
      <header className="dashboard-heading">
        <div>
          <div className="eyebrow">DASHBOARD</div>
          <h1>
            {greeting}, {merchantName}
          </h1>
          <p>Here’s what’s happening with your payments today.</p>
        </div>
        <Button
          type="primary"
          size="large"
          icon={<PlusOutlined />}
          onClick={() => setRequestOpen(true)}
        >
          Create payment link
        </Button>
      </header>

      <section className="stats-grid" aria-label="Payment summary">
        <Card className="stat-card dashboard-stat-card">
          <div className="stat-card-head">
            <span className="stat-icon stat-icon-green">
              <WalletOutlined />
            </span>
            <span className="stat-period">All time</span>
          </div>
          <div className="stat-label">Total collected</div>
          <div className="stat-value">{formatCurrency(totalCollected)}</div>
          <div className="stat-change positive">
            <CheckCircleOutlined /> Paystack-verified
          </div>
        </Card>
        <Card className="stat-card dashboard-stat-card">
          <div className="stat-card-head">
            <span className="stat-icon stat-icon-blue">
              <ShoppingOutlined />
            </span>
            <span className="stat-period">All time</span>
          </div>
          <div className="stat-label">Successful payments</div>
          <div className="stat-value">{successfulTransactions.length}</div>
          <div className="stat-change neutral">
            <span>Server verified</span>
          </div>
        </Card>
        <Card className="stat-card dashboard-stat-card">
          <div className="stat-card-head">
            <span className="stat-icon stat-icon-amber">
              <LinkOutlined />
            </span>
            <span className="stat-period">Current</span>
          </div>
          <div className="stat-label">Open payment links</div>
          <div className="stat-value">{activeLinks}</div>
          <div className="stat-change neutral">
            <span>{pendingTransactions.length} awaiting verification</span>
          </div>
        </Card>
        <Card className="stat-card dashboard-stat-card">
          <div className="stat-card-head">
            <span className="stat-icon stat-icon-violet">
              <ArrowDownOutlined />
            </span>
            <span className="stat-period">Current</span>
          </div>
          <div className="stat-label">Pending payments</div>
          <div className="stat-value">{formatCurrency(pendingAmount)}</div>
          <div className="stat-change neutral">
            <span>Awaiting Paystack verification</span>
          </div>
        </Card>
      </section>

      <section className="overview-grid">
        <Card className="surface-card dashboard-surface-card revenue-card">
          <div className="section-heading">
            <div>
              <h2>Revenue overview</h2>
              <p>Verified payments received in the last seven days</p>
            </div>
            <Tag color="success">KES</Tag>
          </div>
          <div className="revenue-summary">
            <strong>{formatCurrency(weeklyRevenue)}</strong>
            <span>last seven days</span>
          </div>
          <div className="revenue-chart">
            <div className="chart-grid-lines" aria-hidden="true">
              <span>{formatCurrency(chartMax)}</span>
              <span>{formatCurrency(chartMax / 2)}</span>
              <span>0</span>
            </div>
            <svg
              viewBox="0 0 720 188"
              preserveAspectRatio="none"
              role="img"
              aria-label="Verified revenue across the last seven days"
            >
              <defs>
                <linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#12a66a" stopOpacity=".18" />
                  <stop offset="100%" stopColor="#12a66a" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d={`${chartLine} L720 188 L0 188 Z`}
                fill="url(#revenueFill)"
              />
              <path
                d={chartLine}
                fill="none"
                stroke="#12a66a"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="chart-days" aria-hidden="true">
            {chartDays.map((day) => (
              <span key={day.toISOString()}>{format(day, "EEE")}</span>
            ))}
          </div>
        </Card>

        <Card className="surface-card dashboard-surface-card quick-actions-card">
          <div className="section-heading">
            <div>
              <h2>Quick actions</h2>
              <p>Keep your payments moving</p>
            </div>
          </div>
          <button
            type="button"
            className="quick-action"
            onClick={() => setRequestOpen(true)}
          >
            <span className="quick-action-icon">
              <LinkOutlined />
            </span>
            <span className="quick-action-copy">
              <strong>Create a payment link</strong>
              <small>Email a secure Paystack checkout link</small>
            </span>
            <ArrowRightOutlined className="quick-action-arrow" />
          </button>
          <Link className="quick-action" to="/payments">
            <span className="quick-action-icon quick-action-icon-blue">
              <SearchOutlined />
            </span>
            <span className="quick-action-copy">
              <strong>Manage payment links</strong>
              <small>Copy or resend an existing link</small>
            </span>
            <ArrowRightOutlined className="quick-action-arrow" />
          </Link>
          <div className="quick-action-foot">
            <span className="online-indicator" />
            Checkout payments are verified by Paystack
          </div>
        </Card>
      </section>

      <Card
        className="surface-card payments-card dashboard-payments-card"
        id="payment-links"
      >
        <div className="section-heading payments-heading">
          <div>
            <h2>Recent payments</h2>
          </div>
        </div>
        <Table<PaymentTransaction>
          className="workspace-table dashboard-payments-table"
          rowKey="id"
          columns={columns}
          dataSource={transactions.slice(0, 5)}
          loading={loading}
          scroll={{ x: 900 }}
          pagination={false}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No verified payments yet."
              />
            ),
          }}
        />
        <div className="table-footer">
          <span>
            Showing <strong>{Math.min(transactions.length, 5)}</strong> of{" "}
            <strong>{transactions.length}</strong> payments
          </span>
          <Link to="/transactions">
            View transactions <ArrowUpOutlined />
          </Link>
        </div>
      </Card>

      <CreatePaymentLinkDrawer
        open={requestOpen}
        setOpen={setRequestOpen}
        onCreated={(link) => setLinks((current) => [link, ...current])}
      />
    </div>
  );
}

function TransactionStatusTag({ status }: { status: TransactionStatus }) {
  const color =
    status === "Successful"
      ? "success"
      : status === "Pending"
        ? "processing"
        : status === "Review"
          ? "warning"
          : status === "Refunded"
            ? "gold"
            : "error";
  return (
    <Tag variant="solid" color={color}>
      {status}
    </Tag>
  );
}

export default Dashboard;
