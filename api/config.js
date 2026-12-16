// Public client config. REOWN_PROJECT_ID comes from cloud.reown.com (it is not a secret).
export default function handler(req, res) {
  res.setHeader('cache-control', 's-maxage=300, stale-while-revalidate=600');
  res.status(200).json({ reownProjectId: process.env.REOWN_PROJECT_ID || null });
}
