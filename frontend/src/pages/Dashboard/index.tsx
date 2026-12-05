import { useMemo, useState } from "react";
import {
  ArrowDownOutlined,
  ArrowRightOutlined,
  ArrowUpOutlined,
  CopyOutlined,
  DownloadOutlined,
  LinkOutlined,
  PlusOutlined,
  SearchOutlined,
  ShoppingOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import {
  Button,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Tag,
  Tooltip,
} from "antd";
import { useAuth } from "../../contexts/authContext";
import { useNotification } from "../../contexts/notificationContext";

type PaymentStatus = "Paid" | "Pending" | "Failed" | "Awaiting payment";
type Payment = {
  id: string;
  customer: string;
  email: string;
  description: string;
  amount: number;
  date: string;
  status: PaymentStatus;
  linkId?: string;
};
type RequestFields = {
  customer: string;
  email: string;
  description: string;
  amount: number;
};

const initialPayments: Payment[] = [
  {
    id: "PD-10482",
    customer: "Amina Wanjiku",
    email: "amina@example.com",
    description: "Brand identity package",
    amount: 42000,
    date: "Today, 10:42 AM",
    status: "Paid",
  },
  {
    id: "PD-10481",
    customer: "Kevin Otieno",
    email: "kevin@example.com",
    description: "Website deposit",
    amount: 65000,
    date: "Today, 9:18 AM",
    status: "Pending",
  },
  {
    id: "PD-10480",
    customer: "Nia Foods",
    email: "accounts@niafoods.co.ke",
    description: "Monthly retainer",
    amount: 28000,
    date: "Yesterday",
    status: "Paid",
  },
  {
    id: "PD-10479",
    customer: "Brian Mwangi",
    email: "brian@example.com",
    description: "Photography session",
    amount: 18500,
    date: "Yesterday",
    status: "Failed",
  },
  {
    id: "PD-10478",
    customer: "Malaika Studio",
    email: "hello@malaika.studio",
    description: "Product design sprint",
    amount: 96000,
    date: "Dec 2, 2026",
    status: "Paid",
  },
];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount);

function Dashboard() {
  const [payments, setPayments] = useState(initialPayments);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [requestOpen, setRequestOpen] = useState(false);
  const [form] = Form.useForm<RequestFields>();
  const { user } = useAuth();
  const notify = useNotification();

  const filteredPayments = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();
    return payments.filter((payment) => {
      const matchesStatus =
        statusFilter === "All statuses" || payment.status === statusFilter;
      const matchesSearch =
        !searchTerm ||
        [payment.id, payment.customer, payment.email, payment.description]
          .join(" ")
          .toLowerCase()
          .includes(searchTerm);
      return matchesStatus && matchesSearch;
    });
  }, [payments, search, statusFilter]);

  const createRequest = (values: RequestFields) => {
    const linkId = Math.random().toString(36).slice(2, 9);
    const request: Payment = {
      id: `PD-${Math.floor(10000 + Math.random() * 90000)}`,
      customer: values.customer.trim(),
      email: values.email.trim(),
      description: values.description.trim(),
      amount: values.amount,
      date: "Just now",
      status: "Awaiting payment",
      linkId,
    };

    setPayments((current) => [request, ...current]);
    setRequestOpen(false);
    form.resetFields();
    notify(
      "success",
      "Your payment request has been added to the preview dashboard.",
      "Payment link created",
    );
  };

  const copyPaymentLink = async (payment: Payment) => {
    const link = `${window.location.origin}/pay/${payment.linkId ?? payment.id}`;
    try {
      await navigator.clipboard.writeText(link);
      notify("success", "The preview link is ready to share.", "Link copied");
    } catch {
      notify(
        "error",
        "Clipboard access was blocked. Copy the link from your browser address bar instead.",
        "Couldn't copy link",
      );
    }
  };

  const merchantName =
    user?.username?.split(" ")[0] || user?.businessName || "there";
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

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
        <article className="stat-card">
          <div className="stat-card-head">
            <span className="stat-icon stat-icon-green">
              <WalletOutlined />
            </span>
            <span className="stat-period">This month</span>
          </div>
          <div className="stat-label">Total collected</div>
          <div className="stat-value">KES 248,500</div>
          <div className="stat-change positive">
            <ArrowUpOutlined /> 18.6% <span>vs last month</span>
          </div>
          <div className="stat-sparkline sparkline-green" aria-hidden="true">
            <svg viewBox="0 0 124 32" preserveAspectRatio="none">
              <path d="M1 27 C18 23 19 26 32 19 S48 22 61 14 75 20 89 9 107 15 123 3" />
            </svg>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-card-head">
            <span className="stat-icon stat-icon-blue">
              <ShoppingOutlined />
            </span>
            <span className="stat-period">This month</span>
          </div>
          <div className="stat-label">Successful payments</div>
          <div className="stat-value">84</div>
          <div className="stat-change positive">
            <ArrowUpOutlined /> 12.4% <span>vs last month</span>
          </div>
          <div className="stat-sparkline sparkline-blue" aria-hidden="true">
            <svg viewBox="0 0 124 32" preserveAspectRatio="none">
              <path d="M1 26 C17 19 24 27 37 16 S53 21 66 13 79 16 93 9 109 13 123 3" />
            </svg>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-card-head">
            <span className="stat-icon stat-icon-amber">
              <LinkOutlined />
            </span>
            <span className="stat-period">All time</span>
          </div>
          <div className="stat-label">Open payment links</div>
          <div className="stat-value">12</div>
          <div className="stat-change neutral">
            <span className="stat-neutral-dot" /> 3 awaiting payment
          </div>
          <div className="stat-sparkline sparkline-amber" aria-hidden="true">
            <svg viewBox="0 0 124 32" preserveAspectRatio="none">
              <path d="M1 26 C14 24 21 16 34 19 S49 10 62 16 78 9 91 12 108 7 123 5" />
            </svg>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-card-head">
            <span className="stat-icon stat-icon-violet">
              <ArrowDownOutlined />
            </span>
            <span className="stat-period">This month</span>
          </div>
          <div className="stat-label">Pending settlement</div>
          <div className="stat-value">KES 18,200</div>
          <div className="stat-change neutral">
            <span className="settlement-date">Next payout · Dec 8</span>
          </div>
          <div className="stat-sparkline sparkline-violet" aria-hidden="true">
            <svg viewBox="0 0 124 32" preserveAspectRatio="none">
              <path d="M1 25 C17 18 24 23 37 16 S54 18 68 10 84 16 97 8 111 10 123 4" />
            </svg>
          </div>
        </article>
      </section>

      <section className="overview-grid">
        <article className="surface-card revenue-card">
          <div className="section-heading">
            <div>
              <h2>Revenue overview</h2>
              <p>Track how your business is doing</p>
            </div>
            <Select
              aria-label="Revenue time range"
              defaultValue="Last 7 days"
              options={[
                { label: "Last 7 days", value: "Last 7 days" },
                { label: "Last 30 days", value: "Last 30 days" },
              ]}
            />
          </div>
          <div className="revenue-summary">
            <strong>KES 82,450</strong>
            <span className="positive">
              <ArrowUpOutlined /> 8.2%
            </span>
            <span>compared to last week</span>
          </div>
          <div className="revenue-chart">
            <div className="chart-grid-lines" aria-hidden="true">
              <span>KES 30k</span>
              <span>KES 20k</span>
              <span>KES 10k</span>
              <span>0</span>
            </div>
            <svg
              viewBox="0 0 720 188"
              preserveAspectRatio="none"
              role="img"
              aria-label="Revenue chart showing an upward trend across the last seven days"
            >
              <defs>
                <linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#12a66a" stopOpacity=".18" />
                  <stop offset="100%" stopColor="#12a66a" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0 148 C38 135 55 140 95 120 S151 132 190 96 242 110 286 89 340 101 383 73 435 91 478 60 531 72 575 40 632 60 670 30 700 42 720 18 V188 H0Z"
                fill="url(#revenueFill)"
              />
              <path
                d="M0 148 C38 135 55 140 95 120 S151 132 190 96 242 110 286 89 340 101 383 73 435 91 478 60 531 72 575 40 632 60 670 30 700 42 720 18"
                fill="none"
                stroke="#12a66a"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="720" cy="18" r="5" fill="#12a66a" />
            </svg>
          </div>
          <div className="chart-days" aria-hidden="true">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>
        </article>

        <article className="surface-card quick-actions-card">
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
              <small>Send a secure request to a customer</small>
            </span>
            <ArrowRightOutlined className="quick-action-arrow" />
          </button>
          <a className="quick-action" href="#payment-links">
            <span className="quick-action-icon quick-action-icon-blue">
              <DownloadOutlined />
            </span>
            <span className="quick-action-copy">
              <strong>Review recent activity</strong>
              <small>See your latest payment updates</small>
            </span>
            <ArrowRightOutlined className="quick-action-arrow" />
          </a>
          <div className="quick-action-foot">
            <span className="online-indicator" />
            Paystack sandbox checkout integration is next
          </div>
        </article>
      </section>

      <section className="surface-card payments-card" id="payment-links">
        <div className="section-heading payments-heading">
          <div>
            <h2>Recent payments</h2>
            <p>Your latest customer activity and payment requests</p>
          </div>
          <div className="payment-controls">
            <Input
              className="payment-search"
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Search payments"
              aria-label="Search payments"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Select
              aria-label="Filter payments by status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { label: "All statuses", value: "All statuses" },
                { label: "Paid", value: "Paid" },
                { label: "Pending", value: "Pending" },
                { label: "Failed", value: "Failed" },
                { label: "Awaiting payment", value: "Awaiting payment" },
              ]}
            />
          </div>
        </div>
        <div className="payments-table-wrap">
          <table className="payments-table" id="transactions">
            <thead>
              <tr>
                <th scope="col">Customer</th>
                <th scope="col">Description</th>
                <th scope="col">Date</th>
                <th scope="col">Status</th>
                <th scope="col" className="amount-column">
                  Amount
                </th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <div className="customer-cell">
                      <span className="customer-avatar">
                        {payment.customer.slice(0, 1).toUpperCase()}
                      </span>
                      <span>
                        <strong>{payment.customer}</strong>
                        <small>{payment.email}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="payment-description">
                      {payment.description}
                    </span>
                    <small className="payment-id">{payment.id}</small>
                  </td>
                  <td className="payment-date">{payment.date}</td>
                  <td>
                    <PaymentStatusTag status={payment.status} />
                  </td>
                  <td className="amount-column payment-amount">
                    {formatCurrency(payment.amount)}
                  </td>
                  <td className="action-column">
                    {payment.status === "Awaiting payment" && (
                      <Tooltip title="Copy preview payment link">
                        <Button
                          type="text"
                          aria-label={`Copy payment link for ${payment.customer}`}
                          icon={<CopyOutlined />}
                          onClick={() => void copyPaymentLink(payment)}
                        />
                      </Tooltip>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredPayments.length === 0 && (
            <Empty
              className="payments-empty"
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="No payments match your filters."
            />
          )}
        </div>
        <div className="table-footer">
          <span>
            Showing <strong>{filteredPayments.length}</strong> of{" "}
            <strong>{payments.length}</strong> payments
          </span>
          <a href="#overview">
            Back to overview <ArrowUpOutlined />
          </a>
        </div>
      </section>

      <Modal
        title={
          <div className="request-modal-title">
            <span className="modal-icon">
              <LinkOutlined />
            </span>
            <span>
              <strong>Create payment link</strong>
              <small>Send a payment request to your customer</small>
            </span>
          </div>
        }
        open={requestOpen}
        onCancel={() => {
          setRequestOpen(false);
          form.resetFields();
        }}
        footer={null}
        destroyOnHidden
        centered
      >
        <div className="request-preview-notice">
          This preview saves the request locally. Payment processing will be
          enabled when the backend and Paystack sandbox are connected.
        </div>
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={createRequest}
          className="request-form"
        >
          <Form.Item
            label="Customer name"
            name="customer"
            rules={[{ required: true, message: "Enter the customer's name." }]}
          >
            <Input size="large" placeholder="e.g. Jamie Lee" />
          </Form.Item>
          <Form.Item
            label="Customer email"
            name="email"
            rules={[
              { required: true, message: "Enter the customer's email." },
              { type: "email", message: "Enter a valid email address." },
            ]}
          >
            <Input size="large" placeholder="jamie@example.com" />
          </Form.Item>
          <Form.Item
            label="What are you charging for?"
            name="description"
            rules={[{ required: true, message: "Add a short description." }]}
          >
            <Input size="large" placeholder="e.g. Design consultation" />
          </Form.Item>
          <Form.Item
            label="Amount (KES)"
            name="amount"
            rules={[
              { required: true, message: "Enter an amount." },
              {
                type: "number",
                min: 1,
                message: "The amount must be greater than zero.",
              },
            ]}
          >
            <InputNumber<number>
              size="large"
              min={1}
              precision={0}
              placeholder="0"
              className="amount-input"
              formatter={(value) =>
                value === undefined || value === null
                  ? ""
                  : `KES ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
              }
              parser={(value) => Number(value?.replace(/[^\d]/g, ""))}
            />
          </Form.Item>
          <div className="request-form-actions">
            <Button
              onClick={() => {
                setRequestOpen(false);
                form.resetFields();
              }}
            >
              Cancel
            </Button>
            <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
              Create preview link
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}

function PaymentStatusTag({ status }: { status: PaymentStatus }) {
  const color =
    status === "Paid"
      ? "success"
      : status === "Failed"
        ? "error"
        : status === "Pending"
          ? "warning"
          : "processing";

  return <Tag color={color}>{status}</Tag>;
}

export default Dashboard;
