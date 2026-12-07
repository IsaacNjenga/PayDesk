import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  UndoOutlined,
} from "@ant-design/icons";

export const formatCurrency = (amount: number, currency = "KES") =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
export const getStatusConfig = (status: string) => {
  switch (status) {
    case "Successful":
      return { color: "success", icon: <CheckCircleOutlined /> };
    case "Pending":
      return { color: "processing", icon: <ClockCircleOutlined /> };
    case "Failed":
      return { color: "error", icon: <CloseCircleOutlined /> };
    case "Refunded":
      return { color: "warning", icon: <UndoOutlined /> };
    default:
      return { color: "default", icon: null };
  }
};