-- ============================================================================
-- 00_auth — seed: master permission catalog
-- ============================================================================
-- Edit freely — this just gets you a real catalog to test against. Keep
-- 'tenant.manage' / 'roles.manage' / 'team.manage' if you keep
-- helper_auth_grant_default_entitlements as-is — every new tenant gets
-- those three by default, self-serve or developer-provisioned.
-- ============================================================================

insert into "00_auth".permissions (id, name, category) values
  ('tenant.manage',   'Manage tenant settings',   'Core'),
  ('roles.manage',    'Create & edit roles',       'Core'),
  ('team.manage',     'Invite & manage staff',     'Core'),
  ('orders.read',     'View orders',               'Orders'),
  ('orders.write',    'Create & edit orders',      'Orders'),
  ('products.read',   'View catalog',              'Products'),
  ('products.write',  'Edit catalog',              'Products'),
  ('whatsapp.manage', 'Manage WhatsApp flows',     'WhatsApp'),
  ('razorpay.refund', 'Issue Razorpay refunds',    'Payments'),
  ('analytics.view',  'View analytics & reports',  'Analytics')
on conflict (id) do nothing;
