import { useMutation } from "convex/react";
import { useNavigate } from "react-router";

import { api } from "../../convex/_generated/api";
import { takeSessions } from "./sessions";

/** Signs this browser out of everything, and goes to the front page. */
export function useLogout(): () => void {
  const endSession = useMutation(api.auth.logout);
  const navigate = useNavigate();
  return () => {
    // Forgotten here even when the server cannot be reached.
    for (const token of takeSessions()) {
      void endSession({ token }).catch(() => null);
    }
    void navigate("/");
  };
}
