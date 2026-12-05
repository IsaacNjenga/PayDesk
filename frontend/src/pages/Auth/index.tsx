import { useState } from "react";
import {
  ArrowRightOutlined,
  CheckCircleFilled,
  LockOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
  UserOutlined,
} from "@ant-design/icons";
import logo from "../../assets/logo.png";
import { Button, Form, Input, Segmented } from "antd";
import { useAuth, type Merchant } from "../../contexts/authContext";
import { useNotification } from "../../contexts/notificationContext";

type AuthFields = {
  fullName?: string;
  businessName?: string;
  email: string;
  password: string;
};

function Auth() {
  const [form] = Form.useForm<AuthFields>();
  const [isRegistering, setIsRegistering] = useState(false);
  const { login } = useAuth();
  const notify = useNotification();

  const handleSubmit = (values: AuthFields) => {
    const email = values.email.trim().toLowerCase();
    const name = values.fullName?.trim() || email.split("@")[0];
    const merchant: Merchant = {
      username: name,
      email,
      businessName: values.businessName?.trim() || name,
    };

    login(merchant, `preview_${Date.now()}`);
    notify(
      "success",
      isRegistering
        ? "Your workspace is ready."
        : "Welcome back to your workspace.",
      isRegistering ? "Workspace Created" : "Logged In",
    );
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
            >
              {isRegistering ? "Create workspace" : "Sign in"}
              <ArrowRightOutlined />
            </Button>
          </Form>

          <div className="auth-security">
            <SafetyCertificateOutlined />
            <span>Your business data stays yours</span>
          </div>
        </div>
        <footer className="auth-footer">
          <span>© {new Date().getFullYear()} PayDesk</span>
        </footer>
      </section>
    </main>
  );
}

export default Auth;
