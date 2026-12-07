import { useEffect, useMemo, useState } from "react";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  DollarOutlined,
  SearchOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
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
import { format } from "date-fns";
import { Link } from "react-router-dom";
import DrawerComponent from "../../components/Drawer";
import { useNotification } from "../../contexts/notificationContext";
import { api, getApiErrorMessage } from "../../services/api";
import { formatCurrency } from "../../utils/reusables";
import type {
  ApiResponse,
  PaymentTransaction,
  TransactionStatus,
} from "../../types/payments";

const { Text } = Typography;

function Transactions() {
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [methodFilter, setMethodFilter] = useState("All methods");
  const [selectedTransaction, setSelectedTransaction] =
    useState<PaymentTransaction | null>(null);
  const [loading, setLoading] = useState(true);
  const notify = useNotification();

  useEffect(() => {
    let active = true;
    const loadTransactions = async () => {
      try {
        const { data: response } =
          await api.get<ApiResponse<PaymentTransaction[]>>("/transactions");
        if (active) setTransactions(response.data);
      } catch (error) {
        if (active) {
          notify(
            "error",
            getApiErrorMessage(error, "Could not load transactions."),
            "Transactions unavailable",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadTransactions();
    return () => {
      active = false;
    };
  }, [notify]);

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return transactions.filter((transaction) => {
      const matchesStatus =
        statusFilter === "All statuses" || transaction.status === statusFilter;
      const matchesMethod =
        methodFilter === "All methods" ||
        transaction.paymentMethod === methodFilter;
      const matchesSearch =
        !query ||
        [
          transaction.reference,
          transaction.description,
          transaction.paymentLinkId,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      return matchesStatus && matchesMethod && matchesSearch;
    });
  }, [methodFilter, search, statusFilter, transactions]);

  const successfulTransactions = transactions.filter(
    (transaction) => transaction.status === "Successful",
  );
  const successfulAmount = successfulTransactions.reduce(
    (total, transaction) => total + (transaction.actualAmount ?? 0),
    0,
  );
  const pendingCount = transactions.filter(
    (transaction) => transaction.status === "Pending",
  ).length;
  const failedCount = transactions.filter(
    (transaction) =>
      transaction.status === "Failed" || transaction.status === "Review",
  ).length;
  const paymentMethods = Array.from(
    new Set(
      transactions
        .map((transaction) => transaction.paymentMethod)
        .filter((method): method is string => Boolean(method)),
    ),
  );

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
      title: "Date of Payment",
      dataIndex: "dateOfPayment",
      key: "dateOfPayment",
      align:'right',
      render: (dateOfPayment: string | null) =>
        dateOfPayment ? format(new Date(dateOfPayment), "MMM d, yyyy, p") : "—",
    },
    {
      title: "Expected Amount",
      dataIndex: "expectedAmount",
      key: "expectedAmount",
      align:'right',
      render: (amount: number, transaction) => (
        <strong className="workspace-amount">
          {formatCurrency(amount, transaction.currency)}
        </strong>
      ),
    },
    {
      title: "Actual Amount",
      dataIndex: "actualAmount",
      key: "actualAmount",
      align:'right',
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
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      align:'right',
      render: (status: TransactionStatus) => (
        <TransactionStatusTag status={status} />
      ),
    },
    {
      title: "",
      key: "actions",
      align: "center",
      render: (_value, transaction) => (
        <Button
          type="text"
          className="workspace-row-action"
          aria-label={`View transaction ${transaction.reference}`}
          onClick={() => setSelectedTransaction(transaction)}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="dashboard-page workspace-page">
      <header className="dashboard-heading">
        <div>
          <div className="eyebrow">TRANSACTION ACTIVITY</div>
          <h1>Transactions</h1>
          <p>Review Paystack-verified payment results.</p>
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
          note="Verified payments"
        />
        <SummaryCard
          icon={<DollarOutlined />}
          iconClass="stat-icon-blue"
          label="Actual collected"
          value={formatCurrency(successfulAmount)}
          note="Based on verified amounts"
        />
        <SummaryCard
          icon={<ClockCircleOutlined />}
          iconClass="stat-icon-amber"
          label="Pending"
          value={String(pendingCount)}
          note="Awaiting Paystack verification"
        />
        <SummaryCard
          icon={<CloseCircleOutlined />}
          iconClass="stat-icon-violet"
          label="Failed or needs review"
          value={String(failedCount)}
          note="Unsuccessful or mismatched"
        />
      </section>
      <div className="workspace-table-filters transaction-filters">
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Search by reference or payment"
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
            ...(
              ["Successful", "Pending", "Failed", "Review", "Refunded"] as const
            ).map((status) => ({ label: status, value: status })),
          ]}
        />
        <Select
          aria-label="Filter transactions by payment method"
          value={methodFilter}
          onChange={setMethodFilter}
          options={[
            { label: "All methods", value: "All methods" },
            ...paymentMethods.map((method) => ({
              label: method,
              value: method,
            })),
          ]}
        />
      </div>

      <Card className="surface-card workspace-table-card">
        <Table<PaymentTransaction>
          className="workspace-table"
          rowKey="id"
          columns={columns}
          dataSource={filteredTransactions}
          loading={loading}
          scroll={{ x: 1040 }}
          pagination={{
            pageSize: 8,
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
      </Card>
      <DrawerComponent
        open={selectedTransaction !== null}
        setOpen={(open) => {
          const isOpen =
            typeof open === "function"
              ? open(selectedTransaction !== null)
              : open;
          if (!isOpen) setSelectedTransaction(null);
        }}
        title={
          <div className="request-modal-title">
            <span className="modal-icon">
              <SwapOutlined />
            </span>
            <span>
              <strong>Transaction details</strong>
              <small>{selectedTransaction?.reference}</small>
            </span>
          </div>
        }
      >
        {selectedTransaction && (
          <Card
            size="small"
            className="transaction-details-card"
            extra={<TransactionStatusTag status={selectedTransaction.status} />}
          >
            <div className="transaction-amount-summary">
              <Text type="secondary">Actual amount</Text>
              <strong>
                {selectedTransaction.actualAmount === null
                  ? "Not available"
                  : formatCurrency(
                      selectedTransaction.actualAmount,
                      selectedTransaction.actualCurrency ??
                        selectedTransaction.currency,
                    )}
              </strong>
              <Text type="secondary">
                Expected{" "}
                {formatCurrency(
                  selectedTransaction.expectedAmount,
                  selectedTransaction.currency,
                )}
              </Text>
            </div>
            <Descriptions
              bordered
              column={1}
              size="medium"
              className="transaction-descriptions"
            >
              <Descriptions.Item label="Payment reference">
                <Space>
                  <Text copyable={{ text: selectedTransaction.reference }}>
                    {selectedTransaction.reference}
                  </Text>
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Description">
                {selectedTransaction.description}
              </Descriptions.Item>
              <Descriptions.Item label="Expected amount">
                {formatCurrency(
                  selectedTransaction.expectedAmount,
                  selectedTransaction.currency,
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Actual amount">
                {selectedTransaction.actualAmount === null
                  ? "—"
                  : formatCurrency(
                      selectedTransaction.actualAmount,
                      selectedTransaction.actualCurrency ??
                        selectedTransaction.currency,
                    )}
              </Descriptions.Item>
              <Descriptions.Item label="Currency">
                {selectedTransaction.actualCurrency ??
                  selectedTransaction.currency}
              </Descriptions.Item>
              <Descriptions.Item label="Payment method">
                {selectedTransaction.paymentMethod ?? "—"}
              </Descriptions.Item>
              <Descriptions.Item label="Fee">
                {selectedTransaction.fee === null
                  ? "—"
                  : formatCurrency(
                      selectedTransaction.fee,
                      selectedTransaction.currency,
                    )}
              </Descriptions.Item>
              <Descriptions.Item label="Date of payment">
                {selectedTransaction.dateOfPayment
                  ? format(
                      new Date(selectedTransaction.dateOfPayment),
                      "MMM d, yyyy, p",
                    )
                  : "—"}
              </Descriptions.Item>
              <Descriptions.Item label="Paystack receipt number">
                {selectedTransaction.receiptNumber ?? "—"}
              </Descriptions.Item>
            </Descriptions>
            {selectedTransaction.status === "Successful" && (
              <Link
                className="receipt-link"
                to={`/checkout/receipt/${encodeURIComponent(selectedTransaction.reference)}`}
              >
                Open printable receipt
              </Link>
            )}
          </Card>
        )}
      </DrawerComponent>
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

export default Transactions;
