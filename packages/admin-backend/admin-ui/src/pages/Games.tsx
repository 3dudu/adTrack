import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Modal, Form, Input, Select, Space, message, Popconfirm } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { gameApi } from '../api';

export default function Games() {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGame, setEditingGame] = useState<any>(null);
  const [form] = Form.useForm();
  const navigate = useNavigate();

  const fetchGames = async () => {
    setLoading(true);
    try {
      const res = await gameApi.list();
      setGames(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchGames(); }, []);

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editingGame) {
      await gameApi.update(editingGame.id, values);
      message.success('已更新');
    } else {
      await gameApi.create(values);
      message.success('已创建');
    }
    setModalOpen(false);
    setEditingGame(null);
    form.resetFields();
    fetchGames();
  };

  const handleDelete = async (id: number) => {
    await gameApi.delete(id);
    message.success('已删除');
    fetchGames();
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
    { title: '应用名称', dataIndex: 'app_name', key: 'app_name' },
    { title: '包名', dataIndex: 'app_package_name', key: 'app_package_name' },
    { title: '平台', dataIndex: 'platform', key: 'platform' },
    { title: '状态', dataIndex: 'status', key: 'status', render: (s: number) => s === 1 ? '启用' : '禁用' },
    {
      title: '操作', key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <a onClick={() => navigate(`/games/${record.id}/rules`)}>归因规则</a>
          <a onClick={() => { setEditingGame(record); form.setFieldsValue(record); setModalOpen(true); }}>编辑</a>
          <Popconfirm title="确认删除?" onConfirm={() => handleDelete(record.id)}>
            <a style={{ color: 'red' }}>删除</a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingGame(null); form.resetFields(); setModalOpen(true); }}>
          新增游戏
        </Button>
      </div>
      <Table dataSource={games} columns={columns} rowKey="id" loading={loading} />
      <Modal
        title={editingGame ? '编辑游戏' : '新增游戏'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); setEditingGame(null); }}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="app_name" label="应用名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="app_package_name" label="包名">
            <Input />
          </Form.Item>
          <Form.Item name="app_store_id" label="商店ID">
            <Input />
          </Form.Item>
          <Form.Item name="platform" label="平台" initialValue="all">
            <Select options={[
              { label: '全部', value: 'all' },
              { label: 'iOS', value: 'ios' },
              { label: 'Android', value: 'android' },
            ]} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
