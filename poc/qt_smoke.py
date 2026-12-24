import sys, time
from PySide6.QtCore import QCoreApplication, QTimer, QUrl
from PySide6.QtMultimedia import QMediaPlayer, QVideoSink
app = QCoreApplication([])
p = QMediaPlayer(); sink = QVideoSink(); p.setVideoSink(sink)
frames = []; t0 = time.perf_counter()
sink.videoFrameChanged.connect(lambda f: frames.append(time.perf_counter()) if f.isValid() else None)
p.errorOccurred.connect(lambda e, s: (print("ERRO", e, s), app.quit()))
p.setSource(QUrl.fromLocalFile(sys.argv[1]))
p.mediaStatusChanged.connect(lambda s: p.play() if s == QMediaPlayer.MediaStatus.LoadedMedia else None)
QTimer.singleShot(4000, app.quit)
app.exec()
print("duracao_ms", p.duration(), "quadros", len(frames), "primeiro_quadro_s", round(frames[0]-t0, 3) if frames else None)
