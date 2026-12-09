import type { z } from 'zod';
import type { releaseReportCards, reportCardQuery, resultsSheetQuery, saveReportCardRemarks, saveResults } from '../modules/admin/results/results.dto';

export type ResultsSheetQuery = z.infer<typeof resultsSheetQuery>;
export type SaveResults = z.infer<typeof saveResults>;
export type ReportCardQuery = z.infer<typeof reportCardQuery>;
export type SaveReportCardRemarks = z.infer<typeof saveReportCardRemarks>;
export type ReleaseReportCards = z.infer<typeof releaseReportCards>;
