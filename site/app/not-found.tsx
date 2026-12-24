import Link from "next/link";
export default function NotFound() {
  return <section className="head"><div className="wrap"><h1>This page is not here</h1><p>The address may be wrong or the page has moved.</p><div className="acts"><Link className="btn" href="/">Go to the home page</Link></div></div></section>;
}
