import { Box, LogIn, LogOut } from "lucide-react";
import { Link } from "react-router";
import Button from "./ui/Button";

interface NavbarProps {
  isSignedIn: boolean;
  username: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

export default function Navbar({ isSignedIn, username, onSignIn, onSignOut }: NavbarProps) {
  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/" className="navbar__brand">
          <Box className="size-5 text-orange-600" />
          Archroom
        </Link>
        {isSignedIn ? (
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-gray-600 sm:inline">@{username}</span>
            <Button variant="outline" size="sm" onClick={onSignOut}>
              <LogOut className="size-4" /> Log out
            </Button>
          </div>
        ) : (
          <Button size="sm" onClick={onSignIn}>
            <LogIn className="size-4" /> Log in with Puter
          </Button>
        )}
      </div>
    </header>
  );
}
