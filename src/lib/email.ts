export async function sendNewBarberEmailNotification(input: {
  name: string;
  phone: string;
  slug: string;
  socialProof: string;
}): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const toEmail = (
    process.env.ADMIN_ALERT_EMAIL ||
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL ||
    "korta.system@gmail.com"
  ).trim();

  if (!apiKey || !toEmail) {
    return false;
  }

  const fromEmail = (
    process.env.RESEND_FROM_EMAIL || "KORTA <onboarding@resend.dev>"
  ).trim();

  const html = `
    <div style="font-family: system-ui, sans-serif; max-width: 520px; margin: 0 auto; background: #09090b; color: #fafafa; padding: 24px; border-radius: 16px; border: 1px solid #27272a;">
      <h2 style="color: #f59e0b; margin-top: 0;">Nueva solicitud en KORTA</h2>
      <p style="color: #d4d4d8; font-size: 14px;">Un barbero acaba de solicitar su estación y espera tu aprobación:</p>
      <ul style="list-style: none; padding: 0; font-size: 14px; line-height: 1.8; color: #e4e4e7;">
        <li><strong>Nombre:</strong> ${input.name}</li>
        <li><strong>Celular:</strong> ${input.phone}</li>
        <li><strong>Red / Referencia:</strong> ${input.socialProof}</li>
        <li><strong>Enlace QR:</strong> /b/${input.slug}</li>
      </ul>
      <p style="font-size: 13px; color: #a1a1aa; margin-top: 20px;">
        Entra a tu panel <strong>/admin</strong> para revisar su perfil y aprobarlo o descartarlo.
      </p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `💈 Nueva solicitud KORTA: ${input.name}`,
        html,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
