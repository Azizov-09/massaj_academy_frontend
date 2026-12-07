import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '@/features/authentication/model/auth-context';
import { VideoUploadDialog } from '@/features/video-upload/ui/video-upload-dialog';
import { toCategory, toLesson } from '@/mocks/contract-models';
import { issueMockToken, mockDb } from '@/mocks/db';
import { setAccessToken } from '@/shared/api/token-store';
import { ToastProvider } from '@/shared/ui';

function renderUploadDialog(replaceLessonId?: string) {
  const admin = mockDb.users.find((u) => u.role === 'ADMIN');
  if (!admin) throw new Error('Admin missing');
  setAccessToken(issueMockToken(admin.id));

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  const replaceLesson = replaceLessonId
    ? (mockDb.lessons.find((l) => l.id === replaceLessonId) ?? null)
    : null;

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <VideoUploadDialog
            open={true}
            onOpenChange={() => undefined}
            categories={mockDb.categories.map(toCategory)}
            defaultCategoryId="cat-1"
            nextSortOrder={5}
            replaceLesson={replaceLesson ? toLesson(replaceLesson) : null}
          />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('Video Upload Workflow Integration (MSW)', () => {
  it('completes upload -> processing -> READY lifecycle and keeps publish disabled until READY', async () => {
    renderUploadDialog();

    fireEvent.change(screen.getByLabelText('Video nomi *'), {
      target: { value: 'Yangi amaliy dars' },
    });

    const publishBtn = screen.getByRole('button', { name: 'Nashr qilish' });
    expect(publishBtn).toBeDisabled();

    const fileInput = screen.getByLabelText('Video faylini tanlash') as HTMLInputElement;
    const file = new File([new Uint8Array([1, 2, 3, 4])], 'lesson.mp4', { type: 'video/mp4' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    fireEvent.click(screen.getByRole('button', { name: 'Yuklashni boshlash' }));

    expect(await screen.findByText('100% (Tayyor)', {}, { timeout: 8000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nashr qilish' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Nashr qilish' }));
    expect(await screen.findByRole('button', { name: 'Nashrdan olish' })).toBeInTheDocument();
  }, 12_000);

  it('handles upload failure and allows retry', async () => {
    renderUploadDialog();

    fireEvent.change(screen.getByLabelText('Video nomi *'), {
      target: { value: 'Xatolik testi' },
    });

    const fileInput = screen.getByLabelText('Video faylini tanlash') as HTMLInputElement;
    const failingFile = new File([new Uint8Array([1, 2, 3])], 'fail-upload.mp4', {
      type: 'video/mp4',
    });
    fireEvent.change(fileInput, { target: { files: [failingFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Yuklashni boshlash' }));

    expect(await screen.findByText('Xatolik yuz berdi', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Qayta urinish' })).toBeInTheDocument();
  });

  it('cancels an active upload cleanly', async () => {
    renderUploadDialog();

    fireEvent.change(screen.getByLabelText('Video nomi *'), {
      target: { value: 'Bekor qilinadigan video' },
    });

    const fileInput = screen.getByLabelText('Video faylini tanlash') as HTMLInputElement;
    // Large enough for 3 chunks so cancel triggers mid-upload
    const chunkableFile = new File([new Uint8Array(1_200_000)], 'cancel-test.webm', {
      type: 'video/webm',
    });
    fireEvent.change(fileInput, { target: { files: [chunkableFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Yuklashni boshlash' }));

    const cancelBtn = await screen.findByRole('button', { name: 'Bekor qilish' });
    fireEvent.click(cancelBtn);

    expect(await screen.findByText('Bekor qilindi')).toBeInTheDocument();
  });

  it('supports replacing video on an existing lesson', async () => {
    renderUploadDialog('les-101');

    expect(screen.getByText(/Videoni almashtirish/)).toBeInTheDocument();

    const fileInput = screen.getByLabelText('Video faylini tanlash') as HTMLInputElement;
    const replacementFile = new File([new Uint8Array([1, 2, 3])], 'updated.webm', {
      type: 'video/webm',
    });
    fireEvent.change(fileInput, { target: { files: [replacementFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Yuklashni boshlash' }));

    expect(await screen.findByText('100% (Tayyor)', {}, { timeout: 8000 })).toBeInTheDocument();
  }, 12_000);
});
