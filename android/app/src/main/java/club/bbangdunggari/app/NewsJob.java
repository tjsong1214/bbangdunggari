package club.bbangdunggari.app;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/** 앱을 열지 않아도 약 15분마다 결투 소식을 확인한다. 정확한 시각은 휴대폰이 정한다. */
public class NewsJob extends JobService {
    private static final int ID = 1;
    private static final long PERIOD = 15 * 60 * 1000L;

    static void schedule(Context c, boolean on) {
        JobScheduler jobs = c.getSystemService(JobScheduler.class);
        if (!on) {
            jobs.cancel(ID);
            return;
        }
        if (jobs.getPendingJob(ID) != null) return;
        jobs.schedule(new JobInfo.Builder(ID, new ComponentName(c, NewsJob.class))
                .setPeriodic(PERIOD).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            try {
                News.check(getApplicationContext());
            } catch (Exception e) {
                // 다음 주기에 다시 묻는다.
            }
            jobFinished(params, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true;
    }
}
