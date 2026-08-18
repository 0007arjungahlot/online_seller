# WhatsApp Multi-Tenant Setup Guide

Follow this step-by-step guide to configure Supabase, Meta WhatsApp Cloud API, and connect your chatbot flow.

---

## Step 1: Supabase Database Setup
In your **Supabase Dashboard > SQL Editor**, run the following scripts in order:
1. Run `01_tables_and_indexes.sql` *(creates schema, tables, indexes, storage buckets & role grants)*.
2. Run `02_rpcs.sql` *(creates all stored procedures, security vault handlers & action routers)*.

---

## Step 2: Supabase Edge Functions Setup
In your **Supabase Dashboard > Edge Functions**:

1. **Deploy Edge Function 1 (`whatsapp-api`)**:
   - Create a new function named `whatsapp-api`.
   - Copy and paste the code from `edge_function_1_api.ts`.
   - Deploy the function.

2. **Deploy Edge Function 2 (`whatsapp-webhook`)**:
   - Create a new function named `whatsapp-webhook`.
   - Copy and paste the code from `edge_function_2_webhook.ts`.
   - Go to function **Settings** and turn **OFF** `Enforce JWT Verification` *(required so Meta can send incoming webhook dispatches)*.
   - Deploy the function.

3. **Set Webhook Secret**:
   - Go to **Edge Functions > Secrets > Add new secret**:
     - **Name**: `WEBHOOK_VERIFY_TOKEN`
     - **Value**: `my_secure_webhook_secret_123` *(or any secure random string)*

---

## Step 3: Meta WhatsApp Cloud API Setup
In your **Meta Developer Dashboard (developers.facebook.com)**:

1. **Configure Webhook**:
   - Navigate to **WhatsApp > Configuration > Webhook**.
   - Click **Edit**:
     - **Callback URL**: `https://<your-project-ref>.supabase.co/functions/v1/whatsapp-webhook`
     - **Verify Token**: `my_secure_webhook_secret_123` *(matches your secret from Step 2)*
   - Click **Verify and Save**.

2. **Subscribe to Webhook Fields**:
   - In the Webhook fields table, click **Subscribe** on the following:
     - `messages` *(Inbound customer messages & delivery status receipts)*
     - `message_template_status_update` *(Template approvals, rejections & status updates)*
     - `phone_number_quality_update` *(Phone quality score GREEN/YELLOW/RED & tier limits)*
     - `phone_number_name_update` *(Business display name verification status)*
     - `account_update` & `account_alerts` *(WABA account status & billing alerts)*
     - `payment_configuration_update` *(Payment and billing configuration events)*
     - `template_category_update` *(Template category reclassifications)*

3. **Collect Credentials**:
   - Copy your **Phone Number ID**.
   - Copy your **WhatsApp Business Account ID (WABA ID)**.
   - Generate a permanent/temproary **Access Token**
---

## Step 4: Connect & Onboard in Frontend Dashboard
Open your dashboard at `http://localhost:3000`:

1. **Onboard Your Phone Number**:
   - Click **`+ Onboard`** at the top right of the dashboard.
   - Enter your **Phone Number ID**, **WABA ID**, and **Access Token**.
   - Click **Save & Connect** *(this automatically encrypts and stores your token in Supabase Vault)*.

2. **Create & Publish Your Flow**:
   - Go to **Flow Builder** (`/dashboard/flow-builder`).
   - Create a flow starting with a **Trigger Node** (set to `any` or keywords like `hi`, `hello`).
   - Connect the Trigger output to a **Text Node** (e.g., *"Hello {{name}}! Welcome to our store."*).
   - Click **Publish Flow**.

---

## Step 5: Test & Troubleshoot
1. Send a WhatsApp message to your business phone number from your phone.
2. The webhook automatically triggers the flow and replies to the user.
3. Open **Troubleshoot & Logs** (`/dashboard/troubleshoot`) to view live paired conversations, delivery status ticks, and diagnostic error logs.