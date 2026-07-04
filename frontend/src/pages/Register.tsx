import { useEffect, useState } from "react";
import { Form, Input, Button, Toast, NavBar } from "antd-mobile";
import { Link, useNavigate } from "react-router-dom";
import { useSendCode, useRegister } from "@/hooks/useAuth";
import { extractError } from "@/lib/api";

export default function RegisterPage() {
  const nav = useNavigate();
  const [counting, setCounting] = useState(0);
  const sendCode = useSendCode();
  const { mutateAsync, isPending } = useRegister();
  const [form] = Form.useForm();

  useEffect(() => {
    if (counting <= 0) return;
    const t = setTimeout(() => setCounting((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [counting]);

  async function onSend() {
    const { email } = await form.validateFields(["email"]).catch(() => ({ email: "" } as { email?: string }));
    if (!email) return;
    try {
      await sendCode.mutateAsync(email);
      Toast.show({ icon: "success", content: "验证码已发送(开发模式下查看后端日志)" });
      setCounting(60);
    } catch (err) {
      Toast.show({ icon: "fail", content: extractError(err) });
    }
  }

  async function onSubmit(values: { email: string; code: string; password: string }) {
    try {
      await mutateAsync(values);
      Toast.show({ icon: "success", content: "注册成功，正在登录" });
      nav("/", { replace: true });
    } catch (err) {
      Toast.show({ icon: "fail", content: extractError(err) });
    }
  }

  return (
    <div>
      <NavBar onBack={() => nav(-1)}>注册账号</NavBar>
      <div style={{ padding: 24 }}>
        <Form layout="vertical" onFinish={onSubmit} form={form}>
          <Form.Item name="email" label="邮箱(网易 163 / QQ / Gmail)" rules={[{ required: true, type: "email" }]}>
            <Input placeholder="your@163.com" clearable />
          </Form.Item>
          <Form.Item
            name="code"
            label="验证码"
            extra={
              counting > 0 ? (
                <span style={{ color: "#999" }}>{counting}s 后重发</span>
              ) : (
                <a onClick={onSend} style={{ color: "#1677ff" }}>
                  发送验证码
                </a>
              )
            }
            rules={[{ required: true, len: 6 }]}
          >
            <Input placeholder="6 位数字" maxLength={6} clearable />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, min: 6 }]}>
            <Input type="password" placeholder="至少 6 位" clearable />
          </Form.Item>
          <div
            style={{
              fontSize: 12,
              color: "#c2410c",
              background: "#fff7ed",
              padding: 12,
              borderRadius: 8,
              marginBottom: 12,
              lineHeight: 1.6,
            }}
          >
            ⚠️ 严禁发布虚假房源及中介信息。系统会记录您的邮箱及绑定的手机号，一旦核实违规，关联账户将永久封禁且不可申诉。
          </div>
          <Button block color="primary" loading={isPending} type="submit">
            完成注册
          </Button>
          <div style={{ marginTop: 16, textAlign: "center" }}>
            已有账号？<Link to="/login" style={{ color: "#1677ff" }}>去登录</Link>
          </div>
        </Form>
      </div>
    </div>
  );
}
