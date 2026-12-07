import { useState } from "react";
import {
  MailOutlined,
  SaveOutlined,
  ShopOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Button, Card, Form, Input } from "antd";
import { useAuth } from "../../contexts/authContext";
import { useNotification } from "../../contexts/notificationContext";
import { api, getApiErrorMessage } from "../../services/api";

type ProfileFields = {
  firstname: string;
  lastname: string;
  businessName: string;
  email: string;
};

function Settings() {
  const { user, token, login } = useAuth();
  const notify = useNotification();
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<ProfileFields>();
  const nameParts = (user?.username ?? "").trim().split(/\s+/);

  const saveProfile = async (values: ProfileFields) => {
    if (!user?.id || !token) {
      notify(
        "error",
        "Your user session is missing profile details. Sign in again.",
        "Unable to update profile",
      );
      return;
    }

    const refreshToken = localStorage.getItem("refreshToken");
    if (!refreshToken) {
      notify(
        "error",
        "Your session cannot be refreshed. Sign in again before updating your profile.",
        "Unable to update profile",
      );
      return;
    }

    setSaving(true);
    try {
      await api.put(`/users/update-user/${user.id}`, {
        firstname: values.firstname.trim(),
        lastname: values.lastname.trim(),
        businessName: values.businessName.trim(),
        email: values.email.trim().toLowerCase(),
      });

      login(
        {
          ...user,
          username:
            [values.firstname.trim(), values.lastname.trim()]
              .filter(Boolean)
              .join(" ") || values.email.trim(),
          email: values.email.trim().toLowerCase(),
          businessName: values.businessName.trim(),
        },
        token,
        refreshToken,
      );
      notify(
        "success",
        "Your profile details have been updated.",
        "Profile saved",
      );
    } catch (error) {
      notify(
        "error",
        getApiErrorMessage(error, "Could not update your profile."),
        "Profile update failed",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dashboard-page workspace-page settings-page">
      <header className="dashboard-heading">
        <div>
          <div className="eyebrow">PREFERENCES</div>
          <h1>Settings</h1>
          <p>Manage your personal and business profile details.</p>
        </div>
      </header>

      <Card className="surface-card dashboard-surface-card settings-card">
        <div className="settings-section-heading">
          <span className="settings-icon">
            <UserOutlined />
          </span>
          <div>
            <h2>Profile information</h2>
            <p>These details are used to identify your PayDesk workspace.</p>
          </div>
        </div>

        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={saveProfile}
          className="settings-form"
          initialValues={{
            firstname: nameParts[0] ?? "",
            lastname: nameParts.slice(1).join(" "),
            businessName: user?.businessName ?? "",
            email: user?.email ?? "",
          }}
        >
          <div className="settings-form-grid">
            <Form.Item
              label="First name"
              name="firstname"
              rules={[{ required: true, message: "Enter your first name." }]}
            >
              <Input
                size="large"
                prefix={<UserOutlined />}
                autoComplete="given-name"
              />
            </Form.Item>
            <Form.Item label="Last name" name="lastname">
              <Input size="large" autoComplete="family-name" />
            </Form.Item>
            <Form.Item
              label="Business name"
              name="businessName"
              rules={[{ required: true, message: "Enter your business name." }]}
            >
              <Input
                size="large"
                prefix={<ShopOutlined />}
                autoComplete="organization"
              />
            </Form.Item>
            <Form.Item
              label="Email address"
              name="email"
              rules={[
                { required: true, message: "Enter your email address." },
                { type: "email", message: "Enter a valid email address." },
              ]}
            >
              <Input
                size="large"
                prefix={<MailOutlined />}
                autoComplete="email"
              />
            </Form.Item>
          </div>
          <div className="settings-form-actions">
            <Button
              type="primary"
              htmlType="submit"
              icon={<SaveOutlined />}
              loading={saving}
            >
              Save changes
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
}

export default Settings;
