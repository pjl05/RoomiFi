import { Form, Input, Button, Toast, NavBar } from "antd-mobile";
import { useNavigate } from "react-router-dom";
import { useBindPhone } from "@/hooks/useAuth";
import { extractError } from "@/lib/api";

export default function BindPhonePage() {
  const nav = useNavigate();
  const { mutateAsync, isPending } = useBindPhone();
  const [form] = Form.useForm();

  async function onSubmit(values: { phone: string }) {
    try {
      await mutateAsync(values.phone);
      Toast.show({ icon: "success", content: "手机号已绑定" });
      nav(-1);
    } catch (err) {
      Toast.show({ icon: "fail", content: extractError(err) });
    }
  }

  return (
    <div>
      <NavBar onBack={() => nav(-1)}>绑定手机号</NavBar>
      <div style={{ padding: 24 }}>
        <p className="muted" style={{ marginBottom: 16 }}>
          手机号会用于: 1) 交易过程中的联系；2) "查看联系方式"功能中向对方展示(需双方均已绑定)。
          <br />
          手机号<b>唯一</b>，不可与他人共用。
        </p>
        <Form form={form} layout="vertical" onFinish={onSubmit}>
          <Form.Item
            name="phone"
            label="手机号"
            rules={[
              { required: true },
              { pattern: /^1[3-9]\d{9}$/, message: "格式不正确(国内 11 位)" },
            ]}
          >
            <Input placeholder="如: 13800138000" maxLength={11} type="number" />
          </Form.Item>
          <Button block color="primary" loading={isPending} type="submit">
            保存
          </Button>
        </Form>
      </div>
    </div>
  );
}
