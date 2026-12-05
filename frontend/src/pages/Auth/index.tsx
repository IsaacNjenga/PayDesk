import { useState } from "react";
import {
  ArrowRightOutlined,
  CheckCircleFilled,
  LockOutlined,
  MailOutlined,
  ShopOutlined,
  UserOutlined,
} from "@ant-design/icons";
import logo from "../../assets/logo.png";
import { Button, Form, Input, Segmented } from "antd";
import { useAuth, type Merchant } from "../../contexts/authContext";
import { useNotification } from "../../contexts/notificationContext";
import { api, getApiErrorMessage } from "../../services/api";

type AuthFields = {
  fullName?: string;
  businessName?: string;
  email: string;
  password: string;
};

type AuthApiUser = {
  id: string;
  email: string;
  firstname: string;
  lastname: string;
  businessName: string;
  avatar: string | null;
  role: string;
};

type AuthApiResponse = {
  success: boolean;
  accessToken: string;
  token?: string;
  refreshToken: string;
  user: AuthApiUser;
};

function Auth() {
  const [form] = Form.useForm<AuthFields>();
  const [isRegistering, setIsRegistering] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const notify = useNotification();

  const handleSubmit = async (values: AuthFields) => {
    setSubmitting(true);
    try {
      const email = values.email.trim().toLowerCase();
      const response = isRegistering
        ? await api.post<AuthApiResponse>("/auth/sign-up", {
            firstname: values.fullName?.trim().split(/\s+/)[0] ?? "",
            lastname:
              values.fullName?.trim().split(/\s+/).slice(1).join(" ") ?? "",
            businessName: values.businessName?.trim() ?? "",
            email,
            password: values.password,
          })
        : await api.post<AuthApiResponse>("/auth/sign-in", {
            email,
            password: values.password,
          });

      const data = response.data;
      const accessToken = data.accessToken || data.token;
      if (!data.success || !accessToken || !data.refreshToken || !data.user) {
        throw new Error("The server returned an incomplete sign-in response.");
      }

      const merchant: Merchant = {
        id: data.user.id,
        username:
          [data.user.firstname, data.user.lastname].filter(Boolean).join(" ") ||
          data.user.email,
        email: data.user.email,
        businessName: data.user.businessName,
        avatar: data.user.avatar,
        role: data.user.role,
      };

      login(merchant, accessToken, data.refreshToken);
      notify(
        "success",
        isRegistering
          ? "Your merchant account is ready."
          : "Welcome back to your workspace.",
        isRegistering ? "Account created" : "Signed in",
      );
    } catch (error) {
      notify(
        "error",
        getApiErrorMessage(
          error,
          isRegistering
            ? "Could not create your account."
            : "Could not sign in.",
        ),
        isRegistering ? "Registration failed" : "Sign-in failed",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const changeMode = (mode: string | number) => {
    setIsRegistering(mode === "Create account");
    form.resetFields();
  };

  return (
    <main className="auth-page">
      <section className="auth-showcase" aria-label="PayDesk introduction">
        <div className="auth-showcase-inner">
          <a className="brand-lockup" href="/" aria-label="PayDesk home">
            <img
              src={logo}
              // className="brand-mark"
              alt="PayDesk logo"
              style={{ height: 50, width: 50 }}
            />
            <span>
              <h2>PayDesk</h2>
            </span>
          </a>

          <div className="showcase-copy">
            <h1>Get paid with less back and forth.</h1>
            <p>
              Create a payment link, share it with your customer, and keep every
              transaction in one clear view.
            </p>

            <div className="showcase-points">
              <div>
                <CheckCircleFilled />
                <span>Simple payment requests</span>
              </div>
              <div>
                <CheckCircleFilled />
                <span>Real-time transaction overview</span>
              </div>
              <div>
                <CheckCircleFilled />
                <span>Secure Paystack checkout, coming next</span>
              </div>
            </div>
          </div>

          {/* <div className="showcase-footnote">
            <SafetyCertificateOutlined />
            <span>Built for growing businesses</span>
          </div> */}
        </div>
        <div className="showcase-orb showcase-orb-one" />
        <div className="showcase-orb showcase-orb-two" />
      </section>

      <section className="auth-panel">
        <div className="auth-mobile-brand brand-lockup">
          <img
            src={logo}
            // className="brand-mark"
            alt="PayDesk logo"
            style={{ height: 40, width: 40 }}
          />
          <span>
            <h3>PayDesk</h3>
          </span>
        </div>
        <div className="auth-form-wrap">
          <div className="auth-form-heading">
            <span className="eyebrow">
              {isRegistering ? "START YOUR WORKSPACE" : "MERCHANT PORTAL"}
            </span>
            <h2>{isRegistering ? "Create your account" : "Welcome back"}</h2>
            <p>
              {isRegistering
                ? "Set up your business workspace in a few steps."
                : "Sign in to manage your payment requests."}
            </p>
          </div>

          <Segmented
            className="auth-segmented"
            block
            options={["Sign in", "Create account"]}
            value={isRegistering ? "Create account" : "Sign in"}
            onChange={changeMode}
          />

          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            onFinish={handleSubmit}
            className="auth-form"
          >
            {isRegistering && (
              <>
                <Form.Item
                  label="Your name"
                  name="fullName"
                  rules={[{ required: true, message: "Enter your name." }]}
                >
                  <Input
                    size="large"
                    prefix={<UserOutlined />}
                    placeholder="John Mwangi"
                    autoComplete="name"
                  />
                </Form.Item>
                <Form.Item
                  label="Business name"
                  name="businessName"
                  rules={[
                    { required: true, message: "Enter your business name." },
                  ]}
                >
                  <Input
                    size="large"
                    prefix={<ShopOutlined />}
                    placeholder="Your business"
                    autoComplete="organization"
                  />
                </Form.Item>
              </>
            )}
            <Form.Item
              label="Business email"
              name="email"
              rules={[
                { required: true, message: "Enter your email address." },
                { type: "email", message: "Enter a valid email address." },
              ]}
            >
              <Input
                size="large"
                prefix={<MailOutlined />}
                placeholder="you@business.com"
                autoComplete="email"
              />
            </Form.Item>
            <Form.Item
              label="Password"
              name="password"
              rules={[
                { required: true, message: "Enter your password." },
                ...(isRegistering
                  ? [
                      {
                        min: 8,
                        message: "Use at least 8 characters.",
                      },
                    ]
                  : []),
              ]}
            >
              <Input.Password
                size="large"
                prefix={<LockOutlined />}
                placeholder="Enter your password"
                autoComplete={
                  isRegistering ? "new-password" : "current-password"
                }
              />
            </Form.Item>

            <Button
              className="auth-submit"
              type="primary"
              size="large"
              htmlType="submit"
              block
              loading={submitting}
            >
              {isRegistering ? "Create workspace" : "Sign in"}
              <ArrowRightOutlined />
            </Button>
          </Form>
        </div>
        <footer className="auth-footer">
          <span>© {new Date().getFullYear()} PayDesk</span>
        </footer>
      </section>
    </main>
  );
}

export default Auth;
