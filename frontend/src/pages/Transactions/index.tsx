import { useMemo, useState } from "react";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  DollarOutlined,
  EyeOutlined,
  SearchOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import {
  Button,
  Descriptions,
  Empty,
  Input,
  Modal,
  Select,
  Table,
  Tag,
  type TableColumnsType,
} from "antd";
import type { ReactNode } from "react";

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
    date: "Today, 10:42 AM",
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
    date: "Today, 9:18 AM",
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
    date: "Yesterday, 4:06 PM",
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
    date: "Yesterday, 1:32 PM",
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
    date: "Dec 2, 2026, 11:24 AM",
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
    date: "Dec 1, 2026, 3:50 PM",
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
    date: "Nov 29, 2026, 9:12 AM",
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
    date: "Nov 28, 2026, 2:37 PM",
    status: "Failed",
    method: "Visa ending 7011",
    reference: "PAY-1G6V9R2",
    fee: 0,
    linkId: "PL-2041",
  },
];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount);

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
        statusFilter === "All statuses" ||
        transaction.status === statusFilter;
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
      title: "Transaction",
      dataIndex: "id",
      key: "id",
      render: (_value, transaction) => (
        <div className="workspace-primary-cell">
          <strong>{transaction.id}</strong>
          <span>{transaction.date}</span>
        </div>
      ),
    },
    {
      title: "Customer",
      dataIndex: "customer",
      key: "customer",
      render: (_value, transaction) => (
        <div className="workspace-customer-cell">
          <span className="workspace-avatar">
            {transaction.customer.charAt(0).toUpperCase()}
          </span>
          <span>
            <strong>{transaction.customer}</strong>
            <small>{transaction.email}</small>
          </span>
        </div>
      ),
    },
    {
      title: "Payment method",
      dataIndex: "method",
      key: "method",
      render: (method: string) => (
        <span className="workspace-method-cell">
          <WalletOutlined />
          {method}
        </span>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: TransactionStatus) => (
        <Tag
          color={
            status === "Successful"
              ? "success"
              : status === "Pending"
                ? "processing"
                : status === "Failed"
                  ? "error"
                  : "default"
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

      <div className="dashboard-notice">
        <span className="notice-icon"><WalletOutlined /></span>
        <p>
          These are sample transactions for preview only. Live payment
          processing is not connected.
        </p>
      </div>

      <section className="stats-grid workspace-stats" aria-label="Transaction summary">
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
            <p>Search your payment activity and inspect individual records.</p>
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
                ...Array.from(new Set(transactions.map((item) => item.method))).map(
                  (method) => ({ label: method, value: method }),
                ),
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
            showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} transactions`,
          }}
          locale={{
            emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No transactions match your filters." />,
          }}
        />
      </section>

      <Modal
        title="Transaction details"
        open={selectedTransaction !== null}
        onCancel={() => setSelectedTransaction(null)}
        footer={
          <Button onClick={() => setSelectedTransaction(null)}>Close</Button>
        }
        centered
      >
        {selectedTransaction && (
          <div className="transaction-details">
            <div className="transaction-details-summary">
              <span className="details-label">Transaction amount</span>
              <strong>{formatCurrency(selectedTransaction.amount)}</strong>
              <Tag
                color={
                  selectedTransaction.status === "Successful"
                    ? "success"
                    : selectedTransaction.status === "Pending"
                      ? "processing"
                      : selectedTransaction.status === "Failed"
                        ? "error"
                        : "default"
                }
              >
                {selectedTransaction.status}
              </Tag>
            </div>
            <Descriptions column={1} size="small" className="transaction-descriptions">
              <Descriptions.Item label="Transaction ID">
                {selectedTransaction.id}
              </Descriptions.Item>
              <Descriptions.Item label="Customer">
                {selectedTransaction.customer} ({selectedTransaction.email})
              </Descriptions.Item>
              <Descriptions.Item label="Description">
                {selectedTransaction.description}
              </Descriptions.Item>
              <Descriptions.Item label="Payment method">
                {selectedTransaction.method}
              </Descriptions.Item>
              <Descriptions.Item label="Payment reference">
                {selectedTransaction.reference}
              </Descriptions.Item>
              <Descriptions.Item label="Payment link">
                {selectedTransaction.linkId}
              </Descriptions.Item>
              <Descriptions.Item label="Processing fee">
                {formatCurrency(selectedTransaction.fee)}
              </Descriptions.Item>
              <Descriptions.Item label="Date">
                {selectedTransaction.date}
              </Descriptions.Item>
            </Descriptions>
          </div>
        )}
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

export default Transactions;
