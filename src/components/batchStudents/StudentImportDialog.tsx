import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { handleApiError } from '@/lib/errorHandler';
import type { StudentImportReport } from '@/types/api';

interface StudentImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** People were added: reload the list. */
  onAdded: () => void;
}

const people = (count: number) => `${count} ${count === 1 ? 'person' : 'people'}`;
const rowsText = (count: number) => `${count} ${count === 1 ? 'row' : 'rows'}`;

/** Uploads ex-students from Excel: template, then a check that saves nothing, then adding. */
export function StudentImportDialog({ open, onOpenChange, onAdded }: StudentImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<StudentImportReport | null>(null);
  const [addAnyway, setAddAnyway] = useState<number[]>([]);
  const [added, setAdded] = useState<number | null>(null);
  const [busy, setBusy] = useState<'template' | 'check' | 'add' | 'problems' | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const reset = () => {
    setFile(null);
    setReport(null);
    setAddAnyway([]);
    setAdded(null);
  };

  const run = async (step: NonNullable<typeof busy>, action: () => Promise<void>) => {
    setBusy(step);
    try {
      await action();
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setBusy(null);
    }
  };

  const choose = (chosen: File) =>
    run('check', async () => {
      // A copy in memory: the browser refuses to send a file again once it was changed in Excel.
      const copy = new File([await chosen.arrayBuffer()], chosen.name, { type: chosen.type });
      const result = await apiClient.checkStudentImport(copy);
      reset();
      setFile(copy);
      setReport(result);
    });

  const add = () =>
    run('add', async () => {
      if (!file) return;
      setAdded(await apiClient.importStudents(file, addAnyway));
      onAdded();
    });

  const downloadProblems = () =>
    run('problems', async () => {
      if (!file) return;
      const form = new FormData();
      form.append('file', file);
      await apiClient.downloadExcel(endpoints.studentImportProblems, 'student-list-to-fix.xlsx', undefined, form);
    });

  const toAdd = (report?.ready ?? 0) + addAnyway.length;
  const allTicked = report !== null && addAnyway.length === report.repeats.length;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="mx-0 max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Upload students from Excel</DialogTitle>
          <DialogDescription>
            {added !== null
              ? 'Finished.'
              : report
                ? `${file?.name}: ${rowsText(report.total)}. Nothing is saved yet.`
                : 'Fill in the template, then upload it. You see what will be added before anything is saved.'}
          </DialogDescription>
        </DialogHeader>

        <input
          ref={input}
          id="student_import_file"
          type="file"
          accept=".xlsx"
          className="sr-only"
          tabIndex={-1}
          aria-label="Excel file"
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            e.target.value = '';
            if (chosen) void choose(chosen);
          }}
        />

        {!report && (
          <div className="space-y-4 text-sm">
            <p className="text-muted-foreground">
              Only the name and an SSC or JSC year are required. Members are on the list already, so leave them out. At most
              2,000 people in one file, without photos.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="gap-2"
                disabled={busy !== null}
                onClick={() =>
                  run('template', () => apiClient.downloadExcel(endpoints.studentImportTemplate, 'student-list-template.xlsx'))
                }
              >
                <Download className="h-4 w-4" />
                {busy === 'template' ? 'Downloading...' : 'Download template'}
              </Button>
              <Button className="gap-2" disabled={busy !== null} onClick={() => input.current?.click()}>
                <Upload className="h-4 w-4" />
                {busy === 'check' ? 'Checking...' : 'Choose filled file'}
              </Button>
            </div>
          </div>
        )}

        {report && added === null && (
          <div className="space-y-4 text-sm">
            <p className="rounded-md bg-green-50 px-3 py-2 font-medium text-green-900">{people(report.ready)} ready to add</p>

            {report.ignored_columns.length > 0 && (
              <p className="rounded-md bg-amber-50 px-3 py-2 text-amber-900">
                Columns not in the template are left out: {report.ignored_columns.join(', ')}
              </p>
            )}

            {report.problems.length > 0 && (
              <section>
                <h3 className="font-semibold text-red-700">{rowsText(report.problems.length)} with mistakes, not added</h3>
                <ul className="mt-2 max-h-48 divide-y overflow-y-auto rounded-md border">
                  {report.problems.map((problem) => (
                    <li key={problem.row} className="px-3 py-2">
                      <span className="font-medium">
                        Row {problem.row}
                        {problem.name && `: ${problem.name}`}
                      </span>
                      <span className="block text-muted-foreground">{problem.errors.join(' ')}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {report.repeats.length > 0 && (
              <section>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold text-amber-800">Skipped as repeats: {rowsText(report.repeats.length)}</h3>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy !== null}
                    onClick={() => setAddAnyway(allTicked ? [] : report.repeats.map((repeat) => repeat.row))}
                  >
                    {allTicked ? 'Untick all' : 'Tick all'}
                  </Button>
                </div>
                <p className="text-muted-foreground">Tick a row to add it anyway, if it is a different person.</p>
                <ul className="mt-2 max-h-48 divide-y overflow-y-auto rounded-md border">
                  {report.repeats.map((repeat) => (
                    <li key={repeat.row}>
                      <label className="flex cursor-pointer items-start gap-3 px-3 py-2">
                        <input
                          type="checkbox"
                          className="mt-0.5 h-4 w-4"
                          disabled={busy !== null}
                          checked={addAnyway.includes(repeat.row)}
                          onChange={(e) =>
                            setAddAnyway((rows) =>
                              e.target.checked ? [...rows, repeat.row] : rows.filter((row) => row !== repeat.row)
                            )
                          }
                        />
                        <span>
                          <span className="font-medium">
                            Row {repeat.row}: {repeat.name}
                          </span>
                          <span className="block text-muted-foreground">{repeat.reason}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        {report && added !== null && (
          <div className="space-y-3 text-sm">
            <p className="rounded-md bg-green-50 px-3 py-2 font-medium text-green-900">{people(added)} added to the list</p>
            {report.problems.length > 0 && (
              <p>
                {rowsText(report.problems.length)} with mistakes still to fix. Download them, correct each one and upload that
                file.
              </p>
            )}
          </div>
        )}

        {report && (
          <DialogFooter className="gap-2 sm:space-x-0">
            {report.problems.length > 0 && (
              <Button variant="outline" disabled={busy !== null} onClick={downloadProblems}>
                {busy === 'problems' ? 'Downloading...' : 'Download rows with mistakes'}
              </Button>
            )}
            <Button variant="outline" disabled={busy !== null} onClick={() => input.current?.click()}>
              {busy === 'check' ? 'Checking...' : 'Choose another file'}
            </Button>
            {added === null ? (
              <Button disabled={busy !== null || toAdd === 0} onClick={add}>
                {busy === 'add' ? 'Adding...' : `Add ${people(toAdd)}`}
              </Button>
            ) : (
              <Button
                onClick={() => {
                  reset();
                  onOpenChange(false);
                }}
              >
                Close
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
