import { useMemo, useState } from "react";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  DollarOutlined,
  SwapOutlined,
  EyeOutlined,
  SearchOutlined,
  LinkOutlined,
} from "@ant-design/icons";
import {
  Avatar,
  Button,
  Card,
  Divider,
  Descriptions,
  Empty,
  Input,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from "antd";
import type { ReactNode } from "react";
import DrawerComponent from "../../components/Drawer";
import { format } from "date-fns";
import { formatCurrency, getStatusConfig } from "../../utils/reusables";

const { Text } = Typography;

type TransactionStatus = "Successful" | "Pending" | "Failed" | "Refunded";
type Transaction = {
  id: string;
  customer: string;
  email: string;
  description: string;
  amount: number;
  date: string;
  status: TransactionStatus;
  method: string;
  reference: string;
  fee: number;
  linkId: string;
};

const transactions: Transaction[] = [
  {
    id: "PD-TX-80421",
    customer: "Amina Wanjiku",
    email: "amina@example.com",
    description: "Brand identity package",
    amount: 42000,
    date: "2026-12-07T10:42:00+03:00",
    status: "Successful",
    method: "Visa ending 4242",
    reference: "PAY-8X2Q7M1",
    fee: 630,
    linkId: "PL-2048",
  },
  {
    id: "PD-TX-80420",
    customer: "Kevin Otieno",
    email: "kevin@example.com",
    description: "Website deposit",
    amount: 65000,
    date: "2026-12-07T09:18:00+03:00",
    status: "Pending",
    method: "Mobile money",
    reference: "PAY-4R9N2K6",
    fee: 0,
    linkId: "PL-2047",
  },
  {
    id: "PD-TX-80419",
    customer: "Nia Foods",
    email: "accounts@niafoods.co.ke",
    description: "Monthly retainer",
    amount: 28000,
    date: "2026-12-06T16:06:00+03:00",
    status: "Successful",
    method: "Bank transfer",
    reference: "PAY-6F1B8D3",
    fee: 420,
    linkId: "PL-2046",
  },
  {
    id: "PD-TX-80418",
    customer: "Brian Mwangi",
    email: "brian@example.com",
    description: "Photography session",
    amount: 18500,
    date: "2026-12-06T13:32:00+03:00",
    status: "Failed",
    method: "Visa ending 1928",
    reference: "PAY-2C7L5H9",
    fee: 0,
    linkId: "PL-2045",
  },
  {
    id: "PD-TX-80417",
    customer: "Malaika Studio",
    email: "hello@malaika.studio",
    description: "Product design sprint",
    amount: 96000,
    date: "2026-12-02T11:24:00+03:00",
    status: "Successful",
    method: "Mobile money",
    reference: "PAY-3J8W1P4",
    fee: 1440,
    linkId: "PL-2044",
  },
  {
    id: "PD-TX-80416",
    customer: "Wanjiru Kamau",
    email: "wanjiru@example.com",
    description: "Consultation call",
    amount: 8500,
    date: "2026-12-01T15:50:00+03:00",
    status: "Refunded",
    method: "Mastercard ending 6630",
    reference: "PAY-9T5A4E2",
    fee: 0,
    linkId: "PL-2043",
  },
  {
    id: "PD-TX-80415",
    customer: "Peter Njoroge",
    email: "peter@example.com",
    description: "Quarterly support",
    amount: 54000,
    date: "2026-11-29T09:12:00+03:00",
    status: "Successful",
    method: "Bank transfer",
    reference: "PAY-7M3D6K8",
    fee: 810,
    linkId: "PL-2042",
  },
  {
    id: "PD-TX-80414",
    customer: "Zuri Collective",
    email: "finance@zuri.co.ke",
    description: "Event sponsorship",
    amount: 125000,
    date: "2026-11-28T14:37:00+03:00",
    status: "Failed",
    method: "Visa ending 7011",
    reference: "PAY-1G6V9R2",
    fee: 0,
    linkId: "PL-2041",
  },
];

function Transactions() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [methodFilter, setMethodFilter] = useState("All methods");
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return transactions.filter((transaction) => {
      const matchesStatus =
        statusFilter === "All statuses" || transaction.status === statusFilter;
      const matchesMethod =
        methodFilter === "All methods" || transaction.method === methodFilter;
      const matchesSearch =
        !query ||
        [
          transaction.id,
          transaction.customer,
          transaction.email,
          transaction.description,
          transaction.reference,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      return matchesStatus && matchesMethod && matchesSearch;
    });
  }, [methodFilter, search, statusFilter]);

  const successfulTransactions = transactions.filter(
    (transaction) => transaction.status === "Successful",
  );
  const successfulAmount = successfulTransactions.reduce(
    (total, transaction) => total + transaction.amount,
    0,
  );
  const pendingCount = transactions.filter(
    (transaction) => transaction.status === "Pending",
  ).length;
  const failedCount = transactions.filter(
    (transaction) => transaction.status === "Failed",
  ).length;

  const columns: TableColumnsType<Transaction> = [
    {
      title: "Customer",
      dataIndex: "customer",
      key: "customer",
      render: (_value, transaction) => (
        <div className="workspace-customer-cell">
          <Avatar>{transaction.customer.charAt(0).toUpperCase()}</Avatar>
          <span>
            <strong>{transaction.customer}</strong>
            <small>{transaction.email}</small>
          </span>
        </div>
      ),
    },
    {
      title: "Transaction",
      dataIndex: "id",
      key: "id",
      render: (_value, transaction) => (
        <div className="workspace-primary-cell">
          <strong>{transaction.id}</strong>
          <span>{format(transaction.date, "MMM d, yyyy, p")}</span>
        </div>
      ),
    },

    {
      title: "Payment method",
      dataIndex: "method",
      key: "method",
      render: (method: string) => (
        <span className="workspace-method-cell">{method}</span>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: TransactionStatus) => (
        <Tag
          variant="solid"
          color={
            status === "Successful"
              ? "lime"
              : status === "Pending"
                ? "processing"
                : status === "Failed"
                  ? "error"
                  : "gold"
          }
        >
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
      render: (_value, transaction) => (
        <Button
          type="text"
          className="workspace-row-action"
          icon={<EyeOutlined />}
          aria-label={`View transaction ${transaction.id}`}
          onClick={() => setSelectedTransaction(transaction)}
        />
      ),
    },
  ];

  return (
    <div className="dashboard-page workspace-page">
      <header className="dashboard-heading">
        <div>
          <div className="eyebrow">TRANSACTION ACTIVITY</div>
          <h1>Transactions</h1>
          <p>Track payment outcomes and review transaction details.</p>
        </div>
      </header>

      <section
        className="stats-grid workspace-stats"
        aria-label="Transaction summary"
      >
        <SummaryCard
          icon={<CheckCircleOutlined />}
          iconClass="stat-icon-green"
          label="Successful"
          value={String(successfulTransactions.length)}
          note="Completed payments"
        />
        <SummaryCard
          icon={<DollarOutlined />}
          iconClass="stat-icon-blue"
          label="Successful volume"
          value={formatCurrency(successfulAmount)}
          note="Net of pending and failed"
        />
        <SummaryCard
          icon={<ClockCircleOutlined />}
          iconClass="stat-icon-amber"
          label="Pending"
          value={String(pendingCount)}
          note="Awaiting confirmation"
        />
        <SummaryCard
          icon={<CloseCircleOutlined />}
          iconClass="stat-icon-violet"
          label="Failed"
          value={String(failedCount)}
          note="Needs follow-up"
        />
      </section>

      <section className="surface-card workspace-table-card">
        <div className="workspace-table-heading">
          <div>
            <h2>All transactions</h2>
          </div>
          <div className="workspace-table-filters transaction-filters">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Search transactions"
              aria-label="Search transactions"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Select
              aria-label="Filter transactions by status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { label: "All statuses", value: "All statuses" },
                { label: "Successful", value: "Successful" },
                { label: "Pending", value: "Pending" },
                { label: "Failed", value: "Failed" },
                { label: "Refunded", value: "Refunded" },
              ]}
            />
            <Select
              aria-label="Filter transactions by payment method"
              value={methodFilter}
              onChange={setMethodFilter}
              options={[
                { label: "All methods", value: "All methods" },
                ...Array.from(
                  new Set(transactions.map((item) => item.method)),
                ).map((method) => ({ label: method, value: method })),
              ]}
            />
          </div>
        </div>
        <Table<Transaction>
          className="workspace-table"
          rowKey="id"
          columns={columns}
          dataSource={filteredTransactions}
          scroll={{ x: 850 }}
          pagination={{
            pageSize: 6,
            showSizeChanger: false,
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} of ${total} transactions`,
          }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No transactions match your filters."
              />
            ),
          }}
        />
      </section>

      <DrawerComponent
        open={selectedTransaction !== null}
        setOpen={(open) => {
          const isOpen =
            typeof open === "function"
              ? open(selectedTransaction !== null)
              : open;
          if (!isOpen) setSelectedTransaction(null);
        }}
        title=<div className="request-modal-title">
          <span className="modal-icon">
            <SwapOutlined />
          </span>
          <span>
            <strong>Transaction Details</strong>
            {/* <small>Prepare a request for your customer</small> */}
          </span>
        </div>
      >
        {selectedTransaction && (
          <Card
            size="small"
            title="Transaction Details"
            className="transaction-details-card"
            extra={
              <Tag
                variant="solid"
                color={getStatusConfig(selectedTransaction.status).color}
                icon={getStatusConfig(selectedTransaction.status).icon}
                style={{ margin: 0, paddingInline: 8, paddingBlock: 2 }}
              >
                {selectedTransaction.status}
              </Tag>
            }
          >
            {/* Summary Header */}
            <div style={{ textAlign: "center", padding: "12px 0 16px" }}>
              <Text type="secondary" style={{ fontSize: 13 }}>
                Transaction Amount
              </Text>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 600,
                  lineHeight: 1.2,
                  marginTop: 4,
                }}
              >
                {formatCurrency(selectedTransaction.amount)}
              </div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Fee: {formatCurrency(selectedTransaction.fee)}
              </Text>
            </div>

            <Divider style={{ margin: "4px 0 16px 0" }} />

            {/* Metadata Descriptions */}
            <Descriptions
              column={1}
              size="small"
              bordered={false}
              labelStyle={{ color: "#8c8c8c", width: "130px" }}
              contentStyle={{ fontWeight: 500 }}
              className="transaction-descriptions"
            >
              <Descriptions.Item label="Transaction ID">
                <Space>
                  <Text copyable={{ text: selectedTransaction.id }}>
                    {selectedTransaction.id}
                  </Text>
                </Space>
              </Descriptions.Item>

              <Descriptions.Item label="Customer">
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 2 }}
                >
                  <div>{selectedTransaction.customer}</div>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {selectedTransaction.email}
                  </Text>
                </div>
              </Descriptions.Item>

              <Descriptions.Item label="Description">
                {selectedTransaction.description}
              </Descriptions.Item>

              <Descriptions.Item label="Payment method">
                {selectedTransaction.method}
              </Descriptions.Item>

              <Descriptions.Item label="Reference">
                <Space>
                  <Text code copyable={{ text: selectedTransaction.reference }}>
                    {selectedTransaction.reference}
                  </Text>
                </Space>
              </Descriptions.Item>

              <Descriptions.Item label="Payment link ID">
                <Space size={4}>
                  <LinkOutlined style={{ color: "#1677ff" }} />
                  <Text type="secondary">{selectedTransaction.linkId}</Text>
                </Space>
              </Descriptions.Item>

              <Descriptions.Item label="Date">
                {format(selectedTransaction.date, "MMM d, yyyy, p")}
              </Descriptions.Item>
            </Descriptions>
          </Card>
        )}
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

export default Transactions;
