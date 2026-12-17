
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  GoogleAuthProvider,
  GithubAuthProvider,
  signInWithRedirect,
  getRedirectResult,
  signInWithPopup,
} from "firebase/auth";

import { auth } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";

export default function Auth() {
  const router = useRouter();

  const {
    isAuthenticated,
    loading: authLoading,
    error: authError,
  } = useAuth();

  const [mode, setMode] = useState("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isSignup = mode === "signup";

  // Google and GitHub authentication
  async function handleOAuthSignIn(providerName) {
  setLoading(true);
  setError("");
  setMessage("");

  try {
    let provider;

    if (providerName === "google") {
      provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: "select_account",
      });
    } else {
      provider = new GithubAuthProvider();
      provider.addScope("read:user");
      provider.addScope("user:email");
    }

    const result = await signInWithPopup(auth, provider);

    alert(
      `FIREBASE LOGIN SUCCESS!\nProvider: ${providerName}\nEmail: ${result.user.email}`
    );

  } catch (err) {
    console.error("OAuth error:", err);

    alert(
      `FIREBASE LOGIN FAILED\nCode: ${err.code}\nMessage: ${err.message}`
    );

    setError(`${err.code}: ${err.message}`);
  } finally {
    setLoading(false);
  }
  }

  // Check OAuth redirect result
  /*useEffect(() => {
  alert("Checking Firebase OAuth redirect...");

  getRedirectResult(auth)
    .then((result) => {
      if (result?.user) {
        alert(
          `SUCCESS!\nProvider: ${result.providerId}\nEmail: ${result.user.email}`
        );
      } else {
        alert(
          "NO REDIRECT RESULT\nFirebase returned null. OAuth did not complete or no redirect result was found."
        );
      }
    })
    .catch((err) => {
      alert(
        `FIREBASE REDIRECT ERROR\nCode: ${err.code}\nMessage: ${err.message}`
      );
    });
}, []);*/

  // Redirect authenticated users
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace("/");
    }
  }, [authLoading, isAuthenticated, router]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setMessage("");
    setError("");
    setPassword("");
  }

  // Email signup and login
  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      if (isSignup) {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        if (name.trim()) {
          await updateProfile(credential.user, {
            displayName: name.trim(),
          });
        }

        await sendEmailVerification(credential.user);
        await signOut(auth);

        setMessage(
          "Account created. Check your email and verify your address before signing in."
        );

        setMode("login");
        setPassword("");
      } else {
        const credential = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        if (!credential.user.emailVerified) {
          await signOut(auth);

          setError(
            "Please verify your email before signing in. Check your inbox."
          );

          return;
        }

        await credential.user.getIdToken(true);

        setMessage("Checking your account...");
      }
    } catch (err) {
      console.error("Email authentication error:", err);

      const messages = {
        "auth/email-already-in-use":
          "An account with this email already exists.",
        "auth/invalid-email":
          "Enter a valid email address.",
        "auth/weak-password":
          "Your password must be at least 6 characters.",
        "auth/invalid-credential":
          "Incorrect email or password.",
        "auth/user-not-found":
          "No account was found with this email.",
        "auth/wrong-password":
          "Incorrect email or password.",
        "auth/too-many-requests":
          "Too many attempts. Please try again later.",
        "auth/network-request-failed":
          "Network error. Check your internet connection.",
      };

      setError(
        messages[err.code] ||
        `Something went wrong: ${err.code || err.message}`
      );
    } finally {
      setLoading(false);
    }
  }

  // Password reset
  async function handleForgotPassword() {
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      await sendPasswordResetEmail(auth, email.trim());

      setMessage("Password reset email sent. Check your inbox.");
    } catch (err) {
      setError(
        err.code === "auth/user-not-found"
          ? "No account was found with this email."
          : `Could not send reset email: ${err.code || err.message}`
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#fafafa] px-5 py-12 flex items-center justify-center">
      <div className="w-full max-w-[420px]">

        <div className="text-center mb-9">
          <div className="mx-auto mb-5 h-14 w-14 overflow-hidden rounded-2xl">
            <Image
              src="/fullstackintelligence.jpg"
              alt="FullstackIntelligence"
              width={56}
              height={56}
              className="h-full w-full object-cover"
              priority
            />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
            FullstackIntelligence
          </h1>

          <p className="mt-2 text-sm text-[#737373]">
            Understand your FullstackIntelligence, simply.
          </p>
        </div>

        <section className="rounded-2xl border border-[#e8e8e8] bg-white p-7 shadow-[0_8px_35px_rgba(0,0,0,0.04)]">

          <div className="mb-7">
            <h2 className="text-xl font-semibold text-[#171717]">
              {isSignup ? "Create your account" : "Welcome back"}
            </h2>

            <p className="mt-1.5 text-sm text-[#737373]">
              {isSignup
                ? "Get started with FullstackIntelligence."
                : "Sign in to continue to your workspace."}
            </p>
          </div>

          {/* OAuth buttons */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => handleOAuthSignIn("google")}
              disabled={loading}
              className="h-11 rounded-xl border border-[#e5e5e5] flex items-center justify-center gap-2 text-sm font-medium text-[#404040] hover:bg-gray-50 disabled:opacity-50"
            >
              <span className="font-bold text-base">G</span>
              Google
            </button>

            <button
              type="button"
              onClick={() => handleOAuthSignIn("github")}
              disabled={loading}
              className="h-11 rounded-xl border border-[#e5e5e5] flex items-center justify-center gap-2 text-sm font-medium text-[#404040] hover:bg-gray-50 disabled:opacity-50"
            >
              <span className="font-bold text-base">GH</span>
              GitHub
            </button>
          </div>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#eeeeee]" />
            </div>

            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-xs text-[#a3a3a3]">
                OR CONTINUE WITH EMAIL
              </span>
            </div>
          </div>

          {authError && (
            <p
              role="alert"
              className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {authError}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">

            {isSignup && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#404040]">
                  Full name
                </label>

                <input
                  type="text"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  className="h-11 w-full rounded-xl border border-[#e5e5e5] px-3.5 text-sm outline-none transition focus:border-[#171717] focus:ring-2 focus:ring-black/5"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#404040]">
                Email address
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="h-11 w-full rounded-xl border border-[#e5e5e5] px-3.5 text-sm outline-none transition focus:border-[#171717] focus:ring-2 focus:ring-black/5"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-sm font-medium text-[#404040]">
                  Password
                </label>

                {!isSignup && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={loading}
                    className="text-xs font-medium text-[#525252] hover:text-black"
                  >
                    Forgot password?
                  </button>
                )}
              </div>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete={
                    isSignup ? "new-password" : "current-password"
                  }
                  className="h-11 w-full rounded-xl border border-[#e5e5e5] px-3.5 pr-12 text-sm outline-none transition focus:border-[#171717] focus:ring-2 focus:ring-black/5"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#737373]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-[#171717] text-sm font-medium text-white flex items-center justify-center gap-2 transition hover:bg-black disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : isSignup
                  ? "Create account →"
                  : "Sign in →"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#737373]">
            {isSignup
              ? "Already have an account?"
              : "Don't have an account?"}{" "}

            <button
              type="button"
              onClick={() => switchMode(isSignup ? "login" : "signup")}
              className="font-semibold text-[#171717] hover:underline"
            >
              {isSignup ? "Sign in" : "Create account"}
            </button>
          </p>

        </section>

        <p className="mt-6 text-center text-xs text-[#a3a3a3]">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>

      </div>
    </main>
  );
}