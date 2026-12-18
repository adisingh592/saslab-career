# SASLab Careers – Internship Application Website

A careers site where people apply for SASLab internships (Full Stack Developer, Social Media Manager, Graphic Designer, Marketing Team, Data Analyst), plus a private admin dashboard for HR.

**Stack:** Next.js 14 · Supabase (database, login, resume storage) · Vercel (hosting) · Resend (emails, optional)

## Pages
| URL | What it does |
|---|---|
| `/` | Home page with the open roles |
| `/apply` | Google sign-in, then the application form (address, role-specific questions, PDF resume). One application per role per Google account |
| `/thank-you` | Confirmation page shown after applying |
| `/admin/login` | Admin login: Google or email and password |
| `/admin` | Dashboard: search, filter by role or status, update status, notes, view or download resumes, CSV export |

---

## Go live in about 30 minutes

### 1. Supabase (database and storage), 10 min
1. Go to supabase.com → **New project** (name: `saslab-careers`, region: Mumbai). Wait for it to finish setting up.
2. Left menu → **SQL Editor** → **New query** → paste everything from `supabase/schema.sql` → **Run**. You should see "Success".
3. Left menu → **Authentication → Users → Add user → Create new user**. Enter the admin email and a strong password and tick **Auto Confirm User**. Repeat for each admin.
4. Left menu → **Project Settings → API**. Keep this tab open: you'll need the **Project URL**, the **anon public** key and the **service_role** key.

### 2. GitHub, 5 min
1. Create a new **private** repository called `saslab-careers`.
2. Click **uploading an existing file** and drag in everything from this folder, *except* `node_modules` and `.next` if they're present. Then **Commit**.

### 3. Vercel (hosting), 10 min
1. Go to vercel.com → **Add New → Project** → import `saslab-careers` from GitHub.
2. Open **Environment Variables** and add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key (**secret**) |
| `ADMIN_EMAILS` | Admin emails, comma-separated, e.g. `hr@saslab.com,you@gmail.com` |
| `RESEND_API_KEY` | *(optional)* Resend API key |
| `EMAIL_FROM` | *(optional)* `SASLab Careers <onboarding@resend.dev>` |

3. Click **Deploy**. Your site will be live at `https://saslab-careers.vercel.app` or similar.

### 4. Google sign-in, 15 min (needed: applicants must sign in with Google to apply)
1. Go to **console.cloud.google.com** → create a project called `SASLab Careers`.
2. **APIs & Services → OAuth consent screen**: choose **External**, set App name `SASLab Careers`, and enter your email as the support and developer contact. Save. Then click **Publish app** so that *anyone* with a Google account can sign in, not only test users.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID** → type **Web application**.
   - Under **Authorized redirect URIs** add: `https://YOUR-PROJECT-ID.supabase.co/auth/v1/callback`
     (you can copy the exact value from Supabase → Authentication → Providers → Google, where it's labelled "Callback URL").
   - Click Create and copy the **Client ID** and **Client secret**.
4. **Supabase → Authentication → Providers → Google** → Enable, paste the Client ID and Client secret, Save.
5. **Supabase → Authentication → URL Configuration**:
   - **Site URL:** `https://your-site.vercel.app` (your real Vercel link)
   - **Redirect URLs:** add `https://your-site.vercel.app/**` (and `http://localhost:3000/**` if you test locally)
   - If you skip this step, Google sends people back to localhost and sign-in looks broken.
6. **Admins** can now click "Sign in with Google" at `/admin/login`. Their Google email must be listed in `ADMIN_EMAILS` in Vercel. Email and password login still works too.

### 5. Test, 5 min
1. Open the site on your phone, sign in with Google and submit a test application with a PDF.
2. Go to `/admin/login`, log in, and check that the application appears. Open the resume and change the status.
3. In Supabase, delete the test row (Table Editor → applications) and its file (Storage → resumes).

---

## Emails (optional)
- Applicants get a confirmation email after they apply. When an admin changes the status to Shortlisted, Interview, Selected or Rejected, the admin can choose to email the applicant.
- **Important:** with the default `onboarding@resend.dev` sender, Resend only sends to **your own** Resend account email, which is fine for testing. To email real applicants, verify a domain in Resend (Domains → Add, e.g. `saslab.com`) and set `EMAIL_FROM=SASLab Careers <careers@saslab.com>`.
- If `RESEND_API_KEY` is empty, emails are simply skipped and everything else still works.

## Custom domain
Vercel → Project → **Settings → Domains** → add `careers.saslab.com`, then add the DNS record it shows at your domain provider.

## Changing things
- **Roles and questions:** edit `lib/roles.js`. That one file controls the home page, the form, the server checks and the admin view.
- **Colours:** change `--brand` at the top of `app/globals.css`.
- **Email wording:** `app/api/apply/route.js` (confirmation) and `app/api/admin/applications/[id]/route.js` (status updates).

## Security
- The `applications` table has Row Level Security turned on with no public policies, so nobody can read it with the public key. Only the server, using the service role key, can access it.
- Resumes are in a **private** bucket. Admins get links that expire after 2 minutes.
- Only emails listed in `ADMIN_EMAILS` can use the admin API, even if someone else creates a Supabase login.
- Applicants must sign in with Google. The saved email always comes from their verified Google account, not from what they type, and each account can apply once per role.
- Resumes must be real PDFs of 4 MB or less (Vercel's upload limit is 4.5 MB). There's a hidden honeypot field to catch spam bots.
- **Never** share the `SUPABASE_SERVICE_ROLE_KEY` or commit a `.env` file.

## Run locally (optional)
```bash
npm install
cp .env.example .env.local   # fill in your values
npm run dev                  # http://localhost:3000
```
