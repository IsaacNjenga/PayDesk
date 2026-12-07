import {
  AppstoreOutlined,
  DownOutlined,
  LeftOutlined,
  LogoutOutlined,
  MoonOutlined,
  RightOutlined,
  SettingOutlined,
  SunOutlined,
  SwapOutlined,
  UserOutlined,
  CreditCardOutlined,
} from "@ant-design/icons";
import logo from "../assets/logo.png";
import { Avatar, Dropdown, Layout, Menu } from "antd";
import type { MenuProps } from "antd";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/authContext";
import { useUser } from "../contexts/userContext";
import { useNotification } from "../contexts/notificationContext";
// import { getApiErrorMessage } from "../services/api";

const { Sider, Footer, Content } = Layout;

const menuConfig = [
  {
    label: "Dashboard",
    icon: <AppstoreOutlined />,
    path: "/",
  },
  {
    label: "Payments",
    icon: <CreditCardOutlined />,
    path: "/payments",
  },
  {
    label: "Transactions",
    icon: <SwapOutlined />,
    path: "/transactions",
  },
  {
    label: "Settings",
    icon: <SettingOutlined />,
    path: "/settings",
  },
];

function Navbar() {
  const location = useLocation();
  const { logout, user, collapsed, setCollapsed } = useAuth();
  const { mode, setMode } = useUser();
  const notify = useNotification();
  const displayName = user?.username || user?.businessName || "Merchant";
  const businessName =
    user?.businessName || user?.email || "Merchant workspace";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const antMenuItems: MenuProps["items"] = menuConfig.map((item) => ({
    key: item.path,
    icon: item.icon,
    label: <Link to={item.path}>{item.label}</Link>,
  }));

  const menuItems: MenuProps["items"] = [
    // {
    //   type: "group",
    //   label: (
    //     <div className="account-menu-summary">
    //       <strong>{displayName}</strong>
    //       <span>{businessName}</span>
    //     </div>
    //   ),
    // },
    // { type: "divider" },
    {
      key: "appearance",
      icon: mode === "light" ? <MoonOutlined /> : <SunOutlined />,
      label: `${mode === "light" ? "Dark" : "Light"} mode`,
    },
    // { type: "divider" },
    {
      key: "logout",
      label: "Sign out",
      icon: <LogoutOutlined />,
      danger: true,
    },
  ];

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "appearance") {
      setMode(mode === "light" ? "dark" : "light");
    } else if (key === "logout") {
      void logout().catch((error: unknown) => {
        notify(
          "warning",
          // `Signed out on this device, but the server session could not be revoked. ${getApiErrorMessage(error, "Try again when the API is available.")}`,
          `Signed out`,
          "Sign-out warning",
        );
        console.warn(error);
      });
    }
  };

  return (
    <Layout className={`app-shell${collapsed ? " sidebar-collapsed" : ""}`}>
      <Sider
        className="sidebar"
        trigger={null}
        collapsible
        collapsed={collapsed}
        breakpoint="md"
        onBreakpoint={(broken) => setCollapsed(broken)}
        width={250}
        collapsedWidth={80}
      >
        <div className="sidebar-brand">
          <Link className="brand-lockup" to="/" aria-label="PayDesk overview">
            <img
              className="brand-logo"
              src={logo}
              alt="PayDesk logo"
              style={{
                height: collapsed ? 30 : 45,
                width: collapsed ? 30 : 45,
              }}
            />
            {!collapsed && <span>PayDesk</span>}
          </Link>
          {!collapsed && (
            <button
              type="button"
              className="sidebar-collapse"
              aria-label="Collapse sidebar"
              onClick={() => setCollapsed(true)}
            >
              <LeftOutlined />
            </button>
          )}
        </div>

        {!collapsed && <div className="sidebar-label">WORKSPACE</div>}
        <Menu
          theme="dark"
          mode="inline"
          className="sidebar-nav"
          aria-label="Main navigation"
          selectedKeys={[location.pathname]}
          inlineCollapsed={collapsed}
          style={{
            background: "transparent",
            flex: 1,
          }}
          items={antMenuItems}
        />

        {collapsed && (
          <div className="sidebar-expand-wrap">
            <button
              type="button"
              className="sidebar-collapse sidebar-expand"
              aria-label="Expand sidebar"
              onClick={() => setCollapsed(false)}
            >
              <RightOutlined />
            </button>
          </div>
        )}

        <Footer className="sidebar-bottom">
          <Dropdown
            menu={{ items: menuItems, onClick: handleMenuClick }}
            placement="topRight"
            trigger={["click"]}
          >
            <button
              type="button"
              className="sidebar-account-menu"
              aria-label={`Account menu for ${displayName}`}
            >
              <Avatar size={32} className="merchant-avatar">
                {initials || <UserOutlined />}
              </Avatar>
              {!collapsed && (
                <>
                  <div className="sidebar-user-copy">
                    <strong>{displayName}</strong>
                    <span>{businessName}</span>
                  </div>
                  <DownOutlined className="account-menu-caret" />
                </>
              )}
            </button>
          </Dropdown>
        </Footer>
      </Sider>

      <div className="main-shell">
        <Content className="main-content">
          <Outlet />
        </Content>
      </div>
    </Layout>
  );
}

export default Navbar;
