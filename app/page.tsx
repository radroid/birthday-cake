"use client";
import { useSyncExternalStore } from "react";
import { Creator } from "../components/creator";
import { Recipient } from "../components/recipient";

function subscribe(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}
function route() {
  return location.pathname + location.hash;
}
export default function Home() {
  const path = useSyncExternalStore(subscribe, route, () => "");
  if (!path)
    return (
      <div className="waiting">
        {/* Shows by itself after a while, in case a script never arrives. */}
        <p>This is taking a while. Reload the page to try again.</p>
      </div>
    );
  return path === "/" ? <Creator /> : <Recipient key={path} path={path} />;
}
