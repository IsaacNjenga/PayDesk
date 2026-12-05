import { useMemo, useState } from "react";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CopyOutlined,
  DollarOutlined,
  LinkOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import {
  Button,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Table,
  Tag,
  Tooltip,
  type TableColumnsType,
} from "antd";
import type { ReactNode } from "react";
import { useNotification } from "../../contexts/notificationContext";

type LinkStatus = "Active" | "Paid" | "Expired";
type PaymentLink = {
  id: string;
  title: string;
  customer: string;
  email: string;
  amount: number;
  createdAt: string;
  status: LinkStatus;
  code: string;
};
type LinkFormValues = {
  title: string;
  customer: string;
  email: string;
  amount: number;
};

const initialLinks: PaymentLink[] = [
  {
    id: "PL-2048",
    title: "Brand identity package",
    customer: "Amina Wanjiku",
    email: "amina@example.com",
    amount: 42000,
    createdAt: "Today, 10:42 AM",
    status: "Paid",
    code: "brand-amina-2048",
  },
  {
    id: "PL-2047",
    title: "Website deposit",
    customer: "Kevin Otieno",
    email: "kevin@example.com",
    amount: 65000,
    createdAt: "Today, 9:18 AM",
    status: "Active",
    code: "website-kevin-2047",
  },
  {
    id: "PL-2046",
    title: "Monthly retainer",
    customer: "Nia Foods",
    email: "accounts@niafoods.co.ke",
    amount: 28000,
    createdAt: "Yesterday",
    status: "Paid",
    code: "retainer-nia-2046",
  },
  {
    id: "PL-2045",
    title: "Photography session",
    customer: "Brian Mwangi",
    email: "brian@example.com",
    amount: 18500,
    createdAt: "Yesterday",
    status: "Expired",
    code: "photo-brian-2045",
  },
  {
    id: "PL-2044",
    title: "Product design sprint",
    customer: "Malaika Studio",
    email: "hello@malaika.studio",
    amount: 96000,
    createdAt: "Dec 2, 2026",
    status: "Active",
    code: "design-malaika-2044",
  },
  {
    id: "PL-2043",
    title: "Consultation call",
    customer: "Wanjiru Kamau",
    email: "wanjiru@example.com",
    amount: 8500,
    createdAt: "Dec 1, 2026",
    status: "Paid",
    code: "consult-wanjiru-2043",
  },
];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount);

function Payments() {
  const [links, setLinks] = useState(initialLinks);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [createOpen, setCreateOpen] = useState(false);
  const [form] = Form.useForm<LinkFormValues>();
  const notify = useNotification();

  const filteredLinks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return links.filter((link) => {
      const matchesStatus =
        statusFilter === "All statuses" || link.status === statusFilter;
      const matchesSearch =
        !query ||
        [link.id, link.title, link.customer, link.email]
          .join(" ")
          .toLowerCase()
          .includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [links, search, statusFilter]);

  const paidLinks = links.filter((link) => link.status === "Paid");
  const collectedAmount = paidLinks.reduce(
    (total, link) => total + link.amount,
    0,
  );
  const activeCount = links.filter((link) => link.status === "Active").length;
  const paidCount = paidLinks.length;
  const expiredCount = links.filter((link) => link.status === "Expired").length;

  const copyLink = async (link: PaymentLink) => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/pay/${link.code}`,
      );
      notify(
        "success",
        "The preview link has been copied to your clipboard.",
        "Link copied",
      );
    } catch {
      notify(
        "error",
        "Clipboard access was blocked by the browser.",
        "Could not copy link",
      );
    }
  };

  const createLink = (values: LinkFormValues) => {
    const code = `request-${Date.now().toString(36)}`;
    const link: PaymentLink = {
      id: `PL-${Date.now().toString().slice(-6)}`,
      title: values.title.trim(),
      customer: values.customer.trim(),
      email: values.email.trim(),
      amount: values.amount,
      createdAt: "Just now",
      status: "Active",
      code,
    };

    setLinks((current) => [link, ...current]);
    setCreateOpen(false);
    form.resetFields();
    notify(
      "success",
      "Your sample payment link is ready to copy and share.",
      "Payment link created",
    );
  };

  const columns: TableColumnsType<PaymentLink> = [
    {
      title: "Payment request",
      dataIndex: "title",
      key: "title",
      render: (_value, link) => (
        <div className="workspace-primary-cell">
          <strong>{link.title}</strong>
          <span>{link.id}</span>
        </div>
      ),
    },
    {
      title: "Customer",
      dataIndex: "customer",
      key: "customer",
      render: (_value, link) => (
        <div className="workspace-customer-cell">
          <span className="workspace-avatar">
            {link.customer.charAt(0).toUpperCase()}
          </span>
          <span>
            <strong>{link.customer}</strong>
            <small>{link.email}</small>
          </span>
        </div>
      ),
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (createdAt: string) => (
        <span className="workspace-muted-cell">{createdAt}</span>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: LinkStatus) => (
        <Tag color={status === "Paid" ? "success" : status === "Active" ? "processing" : "default"}>
          {status}
        </Tag>
      ),
    },
    {
      title: "Amount",
      dataIndex: "amount",
      key: "amount",
      align: "right",
      render: (amount: number) => (
        <strong className="workspace-amount">{formatCurrency(amount)}</strong>
      ),
    },
    {
      title: " ",
      key: "actions",
      align: "right",
      render: (_value, link) => (
        <Tooltip title="Copy preview link">
          <Button
            type="text"
            className="workspace-row-action"
            aria-label={`Copy payment link for ${link.customer}`}
            icon={<CopyOutlined />}
            onClick={() => void copyLink(link)}
          />
        </Tooltip>
      ),
    },
  ];

  return (
    <div className="dashboard-page workspace-page">
      <header className="dashboard-heading">
        <div>
          <div className="eyebrow">PAYMENT LINKS</div>
          <h1>Payment links</h1>
          <p>Create, share, and keep track of payment requests.</p>
        </div>
        <Button
          type="primary"
          size="large"
          icon={<PlusOutlined />}
          onClick={() => setCreateOpen(true)}
        >
          Create payment link
        </Button>
      </header>

      <div className="dashboard-notice">
        <span className="notice-icon"><LinkOutlined /></span>
        <p>
          Sample links are stored in this page only. The preview URLs do not
          open a checkout yet.
        </p>
      </div>

      <section className="stats-grid workspace-stats" aria-label="Payment link summary">
        <SummaryCard
          icon={<LinkOutlined />}
          iconClass="stat-icon-green"
          label="Active links"
          value={String(activeCount)}
          note="Ready to share"
        />
        <SummaryCard
          icon={<CheckCircleOutlined />}
          iconClass="stat-icon-blue"
          label="Paid requests"
          value={String(paidCount)}
          note="Successfully completed"
        />
        <SummaryCard
          icon={<DollarOutlined />}
          iconClass="stat-icon-green"
          label="Collected from links"
          value={formatCurrency(collectedAmount)}
          note="Across paid requests"
        />
        <SummaryCard
          icon={<ClockCircleOutlined />}
          iconClass="stat-icon-amber"
          label="Expired links"
          value={String(expiredCount)}
          note="No longer available"
        />
      </section>

      <section className="surface-card workspace-table-card">
        <div className="workspace-table-heading">
          <div>
            <h2>All payment links</h2>
            <p>Review and manage requests sent to your customers.</p>
          </div>
          <div className="workspace-table-filters">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Search links"
              aria-label="Search payment links"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Select
              aria-label="Filter payment links by status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { label: "All statuses", value: "All statuses" },
                { label: "Active", value: "Active" },
                { label: "Paid", value: "Paid" },
                { label: "Expired", value: "Expired" },
              ]}
            />
          </div>
        </div>
        <Table<PaymentLink>
          className="workspace-table"
          rowKey="id"
          columns={columns}
          dataSource={filteredLinks}
          scroll={{ x: 780 }}
          pagination={{
            pageSize: 6,
            showSizeChanger: false,
            showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} links`,
          }}
          locale={{
            emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No payment links match your filters." />,
          }}
        />
      </section>

      <Modal
        title={
          <div className="request-modal-title">
            <span className="modal-icon"><LinkOutlined /></span>
            <span>
              <strong>Create payment link</strong>
              <small>Prepare a request for your customer</small>
            </span>
          </div>
        }
        open={createOpen}
        onCancel={() => {
          setCreateOpen(false);
          form.resetFields();
        }}
        footer={null}
        destroyOnHidden
        centered
      >
        <div className="request-preview-notice">
          This creates a local preview entry. No payment is processed.
        </div>
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={createLink}
          className="request-form"
        >
          <Form.Item
            label="Request description"
            name="title"
            rules={[{ required: true, message: "Add a short description." }]}
          >
            <Input size="large" placeholder="e.g. Website design deposit" />
          </Form.Item>
          <Form.Item
            label="Customer name"
            name="customer"
            rules={[{ required: true, message: "Enter the customer's name." }]}
          >
            <Input size="large" placeholder="e.g. Alex Morgan" />
          </Form.Item>
          <Form.Item
            label="Customer email"
            name="email"
            rules={[
              { required: true, message: "Enter the customer's email." },
              { type: "email", message: "Enter a valid email address." },
            ]}
          >
            <Input size="large" placeholder="alex@example.com" />
          </Form.Item>
          <Form.Item
            label="Amount (KES)"
            name="amount"
            rules={[
              { required: true, message: "Enter an amount." },
              { type: "number", min: 1, message: "Amount must be greater than zero." },
            ]}
          >
            <InputNumber<number>
              size="large"
              min={1}
              precision={0}
              placeholder="0"
              className="amount-input"
            />
          </Form.Item>
          <div className="request-form-actions">
            <Button
              onClick={() => {
                setCreateOpen(false);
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

function SummaryCard({
  icon,
  iconClass,
  label,
  value,
  note,
}: {
  icon: ReactNode;
  iconClass: string;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <article className="stat-card workspace-stat-card">
      <div className="stat-card-head">
        <span className={`stat-icon ${iconClass}`}>{icon}</span>
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-change neutral">
        <span>{note}</span>
      </div>
    </article>
  );
}

export default Payments;
