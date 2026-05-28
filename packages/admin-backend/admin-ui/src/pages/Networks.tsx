import { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, Switch, message, Popconfirm, Collapse } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { networkApi } from '../api';

export default function Networks() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [protocol, setProtocol] = useState<string>('get');
  const [form] = Form.useForm();

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await networkApi.list();
      setData(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  // Parse config JSON from record, handling both string and object
  const parseConfig = (record: any) => {
    if (!record.config) return {};
    if (typeof record.config === 'string') {
      try { return JSON.parse(record.config); } catch { return {}; }
    }
    return record.config;
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    // Build config JSON from form fields
    const config: any = {};
    if (values.callback_protocol) config.callback_protocol = values.callback_protocol;
    if (values.callback_protocol === 'srn_petalads') {
      config.srn = {};
      if (values.srn_channel_name) config.srn.channel_name = values.srn_channel_name;
      if (values.srn_region) config.srn.region = values.srn_region;
    }
    values.config = Object.keys(config).length > 0 ? config : null;
    // Remove flat fields
    delete values.callback_protocol;
    delete values.srn_channel_name;
    delete values.srn_region;

    if (editing) {
      await networkApi.update(editing.id, values);
      message.success('已更新');
    } else {
      await networkApi.create(values);
      message.success('已创建');
    }
    setModalOpen(false);
    setEditing(null);
    form.resetFields();
    setProtocol('get');
    fetch();
  };

  const openModal = (record?: any) => {
    if (record) {
      setEditing(record);
      const cfg = parseConfig(record);
      const proto = cfg.callback_protocol || 'get';
      setProtocol(proto);
      form.setFieldsValue({
        ...record,
        callback_protocol: proto,
        srn_channel_name: cfg.srn?.channel_name || '',
        srn_region: cfg.srn?.region || 'asia_africa',
      });
    } else {
      setEditing(null);
      form.resetFields();
      setProtocol('get');
    }
    setModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    await networkApi.delete(id);
    message.success('已删除');
    fetch();
  };

  const protocolLabel = (record: any) => {
    const cfg = parseConfig(record);
    switch (cfg.callback_protocol) {
      case 'srn_petalads': return '鲸鸿动能 SRN';
      default: return '标准 GET';
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '媒体名称', dataIndex: 'network_name' },
    { title: '类型', dataIndex: 'network_type' },
    { title: '回报协议', key: 'protocol', render: (_: any, r: any) => protocolLabel(r) },
    { title: '状态', dataIndex: 'status', render: (s: number) => s === 1 ? '启用' : '禁用' },
    {
      title: '操作',
      render: (_: any, record: any) => (
        <>
          <a onClick={() => openModal(record)}>编辑</a>
          <Popconfirm title="确认删除?" onConfirm={() => handleDelete(record.id)}>
            <a style={{ color: 'red', marginLeft: 8 }}>删除</a>
          </Popconfirm>
        </>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>新增媒体</Button>
      </div>
      <Table dataSource={data} columns={columns} rowKey="id" loading={loading} />

      <Modal title={editing ? '编辑媒体' : '新增媒体'} open={modalOpen} onOk={handleSave} onCancel={() => { setModalOpen(false); setEditing(null); }} width={600}>
        <Form form={form} layout="vertical">
          <Form.Item name="network_name" label="媒体名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="network_type" label="媒体类型" rules={[{ required: true }]}>
            <Select options={[
              { label: 'Facebook', value: 'facebook' },
              { label: 'Google', value: 'google' },
              { label: 'TikTok', value: 'tiktok' },
              { label: 'Unity', value: 'unity' },
              { label: 'AppLovin', value: 'applovin' },
              { label: '华为鲸鸿动能', value: 'custom' },
              { label: '自定义', value: 'custom' },
            ]} />
          </Form.Item>

          <Form.Item name="callback_protocol" label="归因回报协议" initialValue="get">
            <Select onChange={setProtocol} options={[
              { label: '标准 GET 回调', value: 'get' },
              { label: '华为鲸鸿动能 SRN v2', value: 'srn_petalads' },
            ]} />
          </Form.Item>

          {protocol === 'srn_petalads' && (
            <Collapse defaultActiveKey={['srn']} items={[{
              key: 'srn',
              label: 'SRN 协议配置',
              children: (
                <>
                  <Form.Item name="srn_channel_name" label="SRN 渠道名称（Petal Ads 分配）" rules={[{ required: true }]}>
                    <Input placeholder="如: your_channel" />
                  </Form.Item>
                  <Form.Item name="srn_region" label="区域站点" initialValue="asia_africa">
                    <Select options={[
                      { label: '欧洲', value: 'europe' },
                      { label: '亚非拉', value: 'asia_africa' },
                      { label: '俄罗斯', value: 'russia' },
                    ]} />
                  </Form.Item>
                </>
              ),
            }]} />
          )}
        </Form>
      </Modal>
    </div>
  );
}
