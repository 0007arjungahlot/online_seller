import React from 'react';
import { SwitcherState } from '../types/context';
import { useTenantSwitcher } from '../core/switcher/useTenantSwitcher';

/**
 * Dropdown listing every tenant the current user belongs to. Selecting
 * one calls `useTenantSwitcher().switchTo(tenantId)`. All items disable
 * and a spinner shows while `switcherState === SWITCHING`, so the user
 * cannot start a second switch mid-flight. See
 * ARCHITECTURE_ORCHESTRATOR.md Subsystem 2.
 */
export function TenantSelector(): React.JSX.Element {
  const { activeTenant, allTenants, switcherState, switchTo } = useTenantSwitcher();
  const isSwitching = switcherState === SwitcherState.Switching;

  return (
    <div style={{ position: 'relative', fontFamily: 'system-ui, sans-serif', fontSize: 14 }}>
      <label style={{ display: 'block', marginBottom: 4, color: '#666' }}>Tenant</label>
      <select
        value={activeTenant?.tenantId ?? ''}
        disabled={isSwitching}
        onChange={(e) => {
          const tenantId = e.target.value;
          if (tenantId) void switchTo(tenantId);
        }}
        style={{
          padding: '6px 10px',
          borderRadius: 6,
          border: '1px solid #ccc',
          minWidth: 180,
          opacity: isSwitching ? 0.6 : 1,
        }}
      >
        {allTenants.map((membership) => (
          <option key={membership.tenantId} value={membership.tenantId}>
            {membership.tenantName}
            {membership.tenantId === activeTenant?.tenantId ? ' (active)' : ''}
          </option>
        ))}
      </select>
      {isSwitching ? (
        <span role="status" style={{ marginLeft: 8, color: '#888' }}>
          Switching&hellip;
        </span>
      ) : null}
    </div>
  );
}
