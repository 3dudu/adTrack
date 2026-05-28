import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Button, Modal, Form, Input, InputNumber, Select, Tag, message, Popconfirm, Card, Spin } from 'antd';
import { PlusOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { ruleApi, algorithmApi, gameApi } from '../api';

export default function Rules() {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const [rules, setRules] = useState([]);
  const [gameName, setGameName] = useState('');
  const [algorithms, setAlgorithms] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [selectedAlgo, setSelectedAlgo] = useState<string>('');
  const [form] = Form.useForm();

  const fetch = async () => {
    if (!gameId) return;
    setLoading(true);
    try {
      const [r, algo, game] = await Promise.all([
        ruleApi.listByGame(Number(gameId)),
        algorithmApi.list(),
        gameApi.get(Number(gameId)),
      ]);
      setRules(r.data.data || []);
      setAlgorithms(algo.data.data || []);
      setGameName(game.data.data?.app_name || '');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, [gameId]);

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editing) {
      await ruleApi.update(editing.id, values);
      message.success('已更新');
    } else {
      await ruleApi.create(Number(gameId), values);
      message.success('已创建');
    }
    setModalOpen(false);
    setEditing(null);
    form.resetFields();
    fetch();
  };

  const handleDelete = async (id: number) => {
    await ruleApi.delete(id);
    message.success('已删除');
    fetch();
  };

  const openCreateModal = () => {
    setEditing(null);
    form.resetFields();
    setSelectedAlgo('');
    setModalOpen(true);
  };

  const openEditModal = (record: any) => {
    setEditing(record);
    const algo = record.algorithm;
    setSelectedAlgo(algo);
    const algoConfig = typeof record.algorithm_config === 'string'
      ? JSON.parse(record.algorithm_config)
      : record.algorithm_config;
    const triggerEvents = typeof record.trigger_events === 'string'
      ? JSON.parse(record.trigger_events)
      : record.trigger_events;
    form.setFieldsValue({
      ...record,
      algorithm: algo,
      trigger_events: triggerEvents,
      algorithm_config: algoConfig ? JSON.stringify(algoConfig, null, 2) : undefined,
    });
    setModalOpen(true);
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '规则名称', dataIndex: 'rule_name' },
    { title: '算法', dataIndex: 'algorithm', render: (a: string) => <Tag>{a}</Tag> },
    {
      title: '触发事件', dataIndex: 'trigger_events',
      render: (events: any) => {
        const parsed = typeof events === 'string' ? JSON.parse(events) : events || [];
        return parsed.map((e: string) => <Tag key={e} color="blue">{e}</Tag>);
      },
    },
    { title: '优先级', dataIndex: 'priority' },
    { title: '状态', dataIndex: 'status', render: (s: number) => s === 1 ? '启用' : '禁用' },
    {
      title: '操作',
      render: (_: any, record: any) => (
        <>
          <a onClick={() => openEditModal(record)}>编辑</a>
          <Popconfirm title="确认删除?" onConfirm={() => handleDelete(record.id)}>
            <a style={{ color: 'red', marginLeft: 8 }}>删除</a>
          </Popconfirm>
        </>
      ),
    },
  ];

  const handleAlgorithmChange = (value: string) => {
    setSelectedAlgo(value);
    const algo = algorithms.find(a => a.name === value);
    if (algo) {
      form.setFieldValue('algorithm_config', JSON.stringify(algo.configSchema?.properties ? {} : {}, null, 2));
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/games')}>返回游戏列表</Button>
        <span style={{ fontSize: 18, fontWeight: 500 }}>{gameName} - 归因规则</span>
      </div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>新增规则</Button>
      </div>
      <Table dataSource={rules} columns={columns} rowKey="id" loading={loading} />

      <Modal title={editing ? '编辑规则' : '新增规则'} open={modalOpen} onOk={handleSave} onCancel={() => { setModalOpen(false); setEditing(null); }} width={700}>
        <Form form={form} layout="vertical">
          <Form.Item name="rule_name" label="规则名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="algorithm" label="归因算法" rules={[{ required: true }]}>
            <Select onChange={handleAlgorithmChange} options={algorithms.map(a => ({ label: `${a.name} - ${a.description}`, value: a.name }))} />
          </Form.Item>
          <Form.Item name="trigger_events" label="触发事件（可触发此规则评估的游戏事件名）" rules={[{ required: true }]}>
            <Select mode="tags" placeholder="输入事件名后回车" />
          </Form.Item>
          {selectedAlgo && (
            <Card title={`${selectedAlgo} 算法配置 (JSON)`} size="small" style={{ marginBottom: 16 }}>
              <Form.Item name="algorithm_config" label="algorithm_config">
                <Input.TextArea rows={10} placeholder="输入算法配置 JSON" />
              </Form.Item>
            </Card>
          )}
          <Form.Item name="priority" label="优先级（数值越大越优先）" initialValue={0}>
            <InputNumber min={0} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
