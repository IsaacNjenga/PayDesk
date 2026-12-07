import { useEffect, useMemo, useState } from "react";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CopyOutlined,
  DollarOutlined,
  LinkOutlined,
  MailOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Empty,
  Form,
  Input,
  Select,
  Table,
  Tag,
  Tooltip,
  type TableColumnsType,
} from "antd";
import type { ReactNode } from "react";
import { format, formatDistanceToNow } from "date-fns";
import DrawerComponent from "../../components/Drawer";
import CreatePaymentLinkDrawer from "../../components/CreatePaymentLinkDrawer";
import { useNotification } from "../../contexts/notificationContext";
import { api, getApiErrorMessage } from "../../services/api";
import { formatCurrency } from "../../utils/reusables";
import type {
  ApiResponse,
  PaymentLink,
  PaymentLinkStatus,
} from "../../types/payments";

type SendLinkFields = { email: string };

function Payments() {
  const [links, setLinks] = useState<PaymentLink[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [createOpen, setCreateOpen] = useState(false);
  const [sendingLink, setSendingLink] = useState<PaymentLink | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [form] = Form.useForm<SendLinkFields>();
  const notify = useNotification();

  useEffect(() => {
    let active = true;
    api
      .get<ApiResponse<PaymentLink[]>>("/payments")
      .then(({ data: response }) => {
        if (active) setLinks(response.data);
      })
      .catch((error: unknown) => {
        if (active) {
          notify(
            "error",
            getApiErrorMessage(error, "Could not load payment links."),
            "Payment links unavailable",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [notify]);

  const filteredLinks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return links.filter((link) => {
      const matchesStatus =
        statusFilter === "All statuses" || link.status === statusFilter;
      const matchesSearch =
        !query ||
        [link.id, link.code, link.title].join(" ").toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [links, search, statusFilter]);

  const paidLinks = links.filter((link) => link.status === "Paid");
  const collectedAmount = paidLinks.reduce(
    (total, link) => total + link.expectedAmount,
    0,
  );
  const activeCount = links.filter((link) => link.status === "Active").length;
  const paidCount = paidLinks.length;
  const expiredCount = links.filter((link) => link.status === "Expired").length;

  const copyLink = async (link: PaymentLink) => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/checkout/${link.code}`,
      );
      notify(
        "success",
        "The checkout link has been copied to your clipboard.",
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

  const sendLink = async ({ email }: SendLinkFields) => {
    if (!sendingLink) {
      notify("error", "Select an active payment link first.", "No link selected");
      return;
    }
    setSending(true);
    try {
      await api.post(`/payments/${sendingLink.id}/send`, {
        email: email.trim().toLowerCase(),
      });
      notify("success", "The checkout link was emailed.", "Payment link sent");
      form.resetFields();
      setSendingLink(null);
    } catch (error) {
      notify(
        "error",
        getApiErrorMessage(error, "Could not send the payment link."),
        "Email delivery failed",
      );
    } finally {
      setSending(false);
    }
  };

  const columns: TableColumnsType<PaymentLink> = [
    {
      title: "Payment Request",
      dataIndex: "title",
      key: "title",
      ellipsis:true,
      render: (title: string, link) => (
        <div className="workspace-primary-cell">
          <strong>{title}</strong>
          <span>{link.code}</span>
        </div>
      ),
    },
    {
      title: "Expected amount",
      dataIndex: "expectedAmount",
      key: "expectedAmount",
      align:'right',
      render: (amount: number, link) => (
        <strong className="workspace-amount">
          {formatCurrency(amount, link.currency)}
        </strong>
      ),
    },
    {
      title: "Date created",
      dataIndex: "createdAt",
      key: "createdAt",
            align:'right',
      render: (createdAt: string) => (
        <div className="workspace-date-cell">
          <span>{format(new Date(createdAt), "MMM d, yyyy, p")}</span>
          <span className="workspace-muted-cell">
            {formatDistanceToNow(new Date(createdAt), { addSuffix: true })}
          </span>
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      align:'right',
      render: (status: PaymentLinkStatus) => (
        <Tag
          variant="solid"
          color={
            status === "Paid" ? "lime" : status === "Active" ? "blue" : "red"
          }
        >
          {status}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      align:'right',
      render: (_value, link) => (
        <div className="workspace-actions">
          <Tooltip title="Copy checkout link">
            <Button
              type="text"
              className="workspace-row-action"
              aria-label={`Copy checkout link for ${link.title}`}
              icon={<CopyOutlined />}
              onClick={() => void copyLink(link)}
            />
          </Tooltip>
          {link.status === "Active" && (
            <Tooltip title="Email checkout link">
              <Button
                type="text"
                className="workspace-row-action"
                aria-label={`Email checkout link for ${link.title}`}
                icon={<MailOutlined />}
                onClick={() => setSendingLink(link)}
              />
            </Tooltip>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="dashboard-page workspace-page">
      <header className="dashboard-heading">
        <div>
          <div className="eyebrow">PAYMENT LINKS</div>
          <h1>Payment links</h1>
          <p>Create, email, and keep track of checkout links.</p>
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

      <section
        className="stats-grid workspace-stats"
        aria-label="Payment link summary"
      >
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
          note="Verified by Paystack"
        />
        <SummaryCard
          icon={<DollarOutlined />}
          iconClass="stat-icon-green"
          label="Expected paid volume"
          value={formatCurrency(collectedAmount)}
          note="From verified payment links"
        />
        <SummaryCard
          icon={<ClockCircleOutlined />}
          iconClass="stat-icon-amber"
          label="Expired links"
          value={String(expiredCount)}
          note="No longer available"
        />
      </section>

      <div className="workspace-table-filters">
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Search payment links"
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

      <Card className="surface-card workspace-table-card">
        <Table<PaymentLink>
          className="workspace-table"
          rowKey="id"
          columns={columns}
          dataSource={filteredLinks}
          loading={loading}
          scroll={{ x: 780 }}
          pagination={{
            pageSize: 8,
            showSizeChanger: false,
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} of ${total} links`,
          }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No payment links match your filters."
              />
            ),
          }}
        />
      </Card>

      <CreatePaymentLinkDrawer
        open={createOpen}
        setOpen={setCreateOpen}
        onCreated={(link) => setLinks((current) => [link, ...current])}
      />

      <DrawerComponent
        open={sendingLink !== null}
        setOpen={(open) => {
          const nextOpen =
            typeof open === "function" ? open(sendingLink !== null) : open;
          if (!nextOpen) {
            form.resetFields();
            setSendingLink(null);
          }
        }}
        title={
          <div className="request-modal-title">
            <span className="modal-icon">
              <MailOutlined />
            </span>
            <span>
              <strong>Email checkout link</strong>
              <small>{sendingLink?.title}</small>
            </span>
          </div>
        }
      >
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={sendLink}
          className="request-form"
        >
          <Form.Item
            label="Recipient email"
            name="email"
            rules={[
              { required: true, message: "Enter the recipient's email." },
              { type: "email", message: "Enter a valid email address." },
            ]}
          >
            <Input size="large" placeholder="customer@example.com" />
          </Form.Item>
          <div className="request-form-actions">
            <Button
              onClick={() => setSendingLink(null)}
              disabled={sending}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              icon={<MailOutlined />}
              loading={sending}
            >
              Send link
            </Button>
          </div>
        </Form>
      </DrawerComponent>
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
    <Card className="stat-card workspace-stat-card">
      <div className="stat-card-head">
        <span className={`stat-icon ${iconClass}`}>{icon}</span>
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-change neutral">
        <span>{note}</span>
      </div>
    </Card>
  );
}

export default Payments;
