interface AuthState {
  isSignedIn: boolean;
  username: string | null;
  userId: string | null;
}

interface AuthContext extends AuthState {
  refreshAuth: () => Promise<boolean>;
  signIn: () => Promise<boolean>;
  signOut: () => Promise<boolean>;
}

interface DesignItem {
  id: string;
  name: string;
  /** Permanent hosted URL of the 2D floor plan (or a data URL before upload). */
  sourceImage: string;
  /** Permanent hosted URL of the AI 3D render. */
  renderedImage?: string;
  timestamp: number;
  ownerId?: string | null;
  isPublic?: boolean;
  updatedAt?: string;
}

interface HostingConfig {
  subdomain: string;
}

interface StoredHostingConfig {
  subdomain: string;
}

interface HostedAsset {
  url: string;
}

interface Generate3DViewParams {
  sourceImage: string;
}

interface Generate3DViewResult {
  renderedImage: string | null;
}

interface CreateProjectParams {
  item: DesignItem;
}

interface UploadProps {
  onComplete: (base64Image: string) => void;
  disabled?: boolean;
}
