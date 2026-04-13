

## Plan: Add Profile Page

### Summary
Create a profile page where authenticated users can view and edit their display name and avatar, accessible from the main camera screen.

### What will be built

1. **New `ProfileScreen` component** (`src/components/ProfileScreen.tsx`)
   - Displays current avatar (with fallback initials) and display name
   - Editable display name input field
   - Avatar upload: pick an image, convert to base64, store in a Supabase storage bucket
   - Save button that updates the `profiles` table via Supabase

2. **Create a storage bucket** for avatar uploads
   - Migration to create `avatars` public bucket with appropriate policies (users can upload/update their own avatar)

3. **Navigation integration**
   - Add a user avatar/icon button in the CameraScreen top bar (replace or sit beside the logout button)
   - Add `"profile"` to the `Screen` type in `Index.tsx` and render `ProfileScreen` in the `AnimatePresence` block
   - Profile screen includes a back button to return to camera

4. **Data flow**
   - Fetch profile from `profiles` table using `useAuth().user.id`
   - On save: upload avatar to storage bucket, get public URL, update `profiles` row with new `display_name` and `avatar_url`
   - Show toast on success/error

### Technical details

- **Storage bucket migration**: Create `avatars` bucket with RLS allowing authenticated users to upload to their own path (`user_id/*`)
- **Files to create**: `src/components/ProfileScreen.tsx`
- **Files to edit**: `src/pages/Index.tsx` (add profile screen state), `src/components/CameraScreen.tsx` (add profile nav button)
- **No changes** to `AuthContext`, `client.ts`, or `types.ts`

