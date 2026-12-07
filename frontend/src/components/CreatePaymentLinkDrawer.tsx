import { useState, type Dispatch, type SetStateAction } from "react";
import { LinkOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Form, Input, InputNumber } from "antd";
import DrawerComponent from "./Drawer";
import { useNotification } from "../contexts/notificationContext";
import { api, getApiErrorMessage } from "../services/api";
import type { ApiResponse, PaymentLink } from "../types/payments";

type PaymentLinkFields = {
  title: string;
  email: string;
  expectedAmount: number;
};

type CreatePaymentLinkDrawerProps = {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  onCreated: (paymentLink: PaymentLink) => void;
};

function CreatePaymentLinkDrawer({
  open,
  setOpen,
  onCreated,
}: CreatePaymentLinkDrawerProps) {
  const [form] = Form.useForm<PaymentLinkFields>();
  const [submitting, setSubmitting] = useState(false);
  const notify = useNotification();

  const closeDrawer = () => {
    setOpen(false);
    form.resetFields();
  };

  const createAndSend = async (values: PaymentLinkFields) => {
    setSubmitting(true);
    try {
      const { data: response } = await api.post<ApiResponse<PaymentLink>>(
        "/payments",
        {
          title: values.title.trim(),
          expectedAmount: values.expectedAmount,
          currency: "KES",
        },
      );
      onCreated(response.data);
      closeDrawer();

      try {
        await api.post(`/payments/${response.data.id}/send`, {
          email: values.email.trim().toLowerCase(),
        });
        notify(
          "success",
          "The checkout link was emailed to the recipient.",
          "Payment link sent",
        );
      } catch (error) {
        notify(
          "warning",
          `The link was created, but the email could not be sent. You can retry from the payment links list. ${getApiErrorMessage(error, "Try again shortly.")}`,
          "Email delivery failed",
        );
      }
    } catch (error) {
      notify(
        "error",
        getApiErrorMessage(error, "Could not create the payment link."),
        "Payment link creation failed",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DrawerComponent
      open={open}
      setOpen={(nextOpen) => {
        const isOpen =
          typeof nextOpen === "function" ? nextOpen(open) : nextOpen;
        if (!isOpen) form.resetFields();
        setOpen(nextOpen);
      }}
      title={
        <div className="request-modal-title">
          <span className="modal-icon">
            <LinkOutlined />
          </span>
          <span>
            <strong>Create payment link</strong>
            <small>Send a secure checkout link to your customer</small>
          </span>
        </div>
      }
    >
      <div className="request-preview-notice">
        The recipient email is used to deliver the link and initialize Paystack
        checkout; PayDesk does not save it.
      </div>
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={createAndSend}
        className="request-form"
      >
        <Form.Item
          label="Payment description"
          name="title"
          rules={[{ required: true, message: "Add a short description." }]}
        >
          <Input size="large" />
        </Form.Item>
        <Form.Item
          label="Recipient email"
          name="email"
          rules={[
            { required: true, message: "Enter the recipient's email." },
            { type: "email", message: "Enter a valid email address." },
          ]}
        >
          <Input size="large" autoComplete="email" />
        </Form.Item>
        <Form.Item
          label="Expected amount (KES)"
          name="expectedAmount"
          rules={[
            { required: true, message: "Enter an amount." },
            {
              type: "number",
              min: 1,
              message: "Amount must be greater than zero.",
            },
          ]}
        >
          <InputNumber<number>
            size="large"
            min={1}
            precision={2}
            className="amount-input"
          />
        </Form.Item>
        <div className="request-form-actions">
          <Button onClick={closeDrawer} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            icon={<PlusOutlined />}
            loading={submitting}
          >
            Create and email link
          </Button>
        </div>
      </Form>
    </DrawerComponent>
  );
}

export default CreatePaymentLinkDrawer;
