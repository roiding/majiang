/**
 * 规则设置面板
 */
import React from 'react';
import { type GameSettings } from '../types/majiang';

interface SettingsProps {
  settings: GameSettings;
  onUpdate: (settings: Partial<GameSettings>) => void;
  onReset: () => void;
}

export const Settings: React.FC<SettingsProps> = ({
  settings,
  onUpdate,
  onReset,
}) => {
  return (
    <div style={{
      padding: 12,
      backgroundColor: '#fafafa',
      borderRadius: 8,
      border: '1px solid #eee',
    }}>
      <div style={{
        fontSize: 14,
        fontWeight: 600,
        color: '#333',
        marginBottom: 12,
      }}>
        规则设置
      </div>

      {/* 开关选项 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <ToggleItem
          label="捉鸡"
          checked={settings.zhuoji}
          onChange={v => onUpdate({ zhuoji: v })}
        />
        <ToggleItem
          label="满堂鸡"
          checked={settings.mantangji}
          onChange={v => onUpdate({ mantangji: v })}
        />
        <ToggleItem
          label="滚滚鸡"
          checked={settings.gungunji}
          onChange={v => onUpdate({ gungunji: v })}
        />
        <ToggleItem
          label="黑八（8筒永远是鸡）"
          checked={settings.heiba}
          onChange={v => onUpdate({ heiba: v })}
        />
        <ToggleItem
          label="报听"
          checked={settings.baoting}
          onChange={v => onUpdate({ baoting: v })}
        />

        {/* 风险偏好 */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <span style={{ fontSize: 13, color: '#555' }}>打法风格</span>
          <div style={{ display: 'flex', gap: 4 }}>
            {(['conservative', 'balanced', 'aggressive'] as const).map(pref => (
              <button
                key={pref}
                onClick={() => onUpdate({ riskPreference: pref })}
                style={{
                  padding: '4px 10px',
                  borderRadius: 4,
                  border: 'none',
                  fontSize: 12,
                  cursor: 'pointer',
                  backgroundColor: settings.riskPreference === pref ? '#1565c0' : '#e0e0e0',
                  color: settings.riskPreference === pref ? '#fff' : '#666',
                }}
              >
                {{ conservative: '保守', balanced: '平衡', aggressive: '激进' }[pref]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 重新开局 */}
      <button
        onClick={onReset}
        style={{
          width: '100%',
          padding: '8px 0',
          marginTop: 16,
          borderRadius: 6,
          border: '1px solid #ef5350',
          backgroundColor: '#fff',
          color: '#ef5350',
          fontSize: 14,
          cursor: 'pointer',
        }}
      >
        重新开局
      </button>
    </div>
  );
};

const ToggleItem: React.FC<{
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  }}>
    <span style={{ fontSize: 13, color: '#555' }}>{label}</span>
    <div
      onClick={() => onChange(!checked)}
      style={{
        width: 44,
        height: 24,
        borderRadius: 12,
        backgroundColor: checked ? '#4caf50' : '#bbb',
        position: 'relative',
        cursor: 'pointer',
        transition: 'background-color 0.2s',
      }}
    >
      <div style={{
        width: 20,
        height: 20,
        borderRadius: '50%',
        backgroundColor: '#fff',
        position: 'absolute',
        top: 2,
        left: checked ? 22 : 2,
        transition: 'left 0.2s',
        boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
      }} />
    </div>
  </div>
);
