import { Form, Input, Button, Toast, NavBar } from "antd-mobile";
import { Link, useNavigate } from "react-router-dom";
import { useLogin } from "@/hooks/useAuth";
import { extractError } from "@/lib/api";

export default function LoginPage() {
  const nav = useNavigate();
  const { mutateAsync, isPending } = useLogin();
  const [form] = Form.useForm();

  async function onSubmit(values: { email: string; password: string }) {
    try {
      await mutateAsync(values);
      Toast.show({ icon: "success", content: "登录成功" });
      nav("/", { replace: true });
    } catch (err) {
      Toast.show({ icon: "fail", content: extractError(err) });
    }
  }

  return (
    <div>
      <NavBar back={null}>真实租房 · 登录</NavBar>
      <div style={{ padding: 24 }}>
        <h2 style={{ marginTop: 12 }}>欢迎回来 👋</h2>
        <p className="muted" style={{ marginBottom: 24 }}>
          登录后浏览附近真实个人房源
        </p>
        <Form form={form} layout="vertical" onFinish={onSubmit} initialValues={{ email: "demo@163.com" }}>
          <Form.Item name="email" label="邮箱" rules={[{ required: true, type: "email" }]}>
            <Input placeholder="your@163.com" clearable />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, min: 6 }]}>
            <Input type="password" placeholder="至少 6 位" clearable />
          </Form.Item>
          <Button block color="primary" loading={isPending} type="submit">
            登录
          </Button>
          <div style={{ marginTop: 16, textAlign: "center" }}>
            还没账号？<Link to="/register" style={{ color: "#1677ff" }}>立即注册</Link>
          </div>
        </Form>
      </div>
    </div>
  );
}
