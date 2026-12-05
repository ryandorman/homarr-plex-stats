<Stack gap="sm" p="sm" h="100%">
  <Group justify="space-between" wrap="nowrap">
    <Group gap="xs" wrap="nowrap">
      <ThemeIcon color="yellow" variant="light"><Icon name="server-2" /></ThemeIcon>
      <Stack gap={0}>
        <Text fw={700}>{options.title}</Text>
        <Text size="xs" c="dimmed">Live server dashboard</Text>
      </Stack>
    </Group>
    <RefreshButton label="Refresh Plex stats" />
  </Group>

  {!options.showTotals && !options.showCharts && !options.showBandwidth && !options.showNowPlaying ? (
    <Text size="sm" c="dimmed">Every section is hidden. Turn one on in the widget settings.</Text>
  ) : null}

  {options.showTotals ? [(data.sessions?.MediaContainer?.Metadata ?? [])].map((streams) => (
    <SimpleGrid key="summary" cols={{ base: 2, sm: 4 }} spacing="xs">
      <Paper withBorder p="xs" radius="md">
        <Text size="xs" c="dimmed">Streams</Text>
        <Text size="lg" fw={700}>{status.sessions?.ok ? streams.length : "—"}</Text>
      </Paper>
      <Paper withBorder p="xs" radius="md">
        <Text size="xs" c="dimmed">Transcoding</Text>
        <Text size="lg" fw={700} c={streams.some((s) => s.TranscodeSession?.videoDecision === "transcode") ? "orange" : null}>
          {status.sessions?.ok ? streams.filter((s) => s.TranscodeSession?.videoDecision === "transcode" || s.TranscodeSession?.audioDecision === "transcode").length : "—"}
        </Text>
      </Paper>
      <Paper withBorder p="xs" radius="md">
        <Text size="xs" c="dimmed">Stream bandwidth</Text>
        <Text size="lg" fw={700}>
          {status.sessions?.ok ? (streams.reduce((sum, s) => sum + (Number(s.Session?.bandwidth) || 0), 0) / 1000).toFixed(1) + " Mbps" : "—"}
        </Text>
        <Text size="xs" c="dimmed">
          {status.sessions?.ok ? "LAN " + (streams.filter((s) => s.Session?.location === "lan").reduce((sum, s) => sum + (Number(s.Session?.bandwidth) || 0), 0) / 1000).toFixed(1) + " · WAN " + (streams.filter((s) => s.Session?.location !== "lan").reduce((sum, s) => sum + (Number(s.Session?.bandwidth) || 0), 0) / 1000).toFixed(1) : ""}
        </Text>
      </Paper>
      {[(data.resources?.MediaContainer?.StatisticsResources ?? []).sort((a, b) => b.at - a.at)[0]].map((latest) => (
        <Paper key="cpu" withBorder p="xs" radius="md">
          <Text size="xs" c="dimmed">Plex / host</Text>
          <Text size="sm" fw={700}>
            {"CPU " + (latest?.processCpuUtilization != null && isFinite(latest.processCpuUtilization) ? Number(latest.processCpuUtilization).toFixed(0) + "%" : "—") + " / " + (latest?.hostCpuUtilization != null && isFinite(latest.hostCpuUtilization) ? Number(latest.hostCpuUtilization).toFixed(0) + "%" : "—")}
          </Text>
          <Text size="sm" fw={700}>
            {"RAM " + (latest?.processMemoryUtilization != null && isFinite(latest.processMemoryUtilization) ? Number(latest.processMemoryUtilization).toFixed(0) + "%" : "—") + " / " + (latest?.hostMemoryUtilization != null && isFinite(latest.hostMemoryUtilization) ? Number(latest.hostMemoryUtilization).toFixed(0) + "%" : "—")}
          </Text>
        </Paper>
      ))}
    </SimpleGrid>
  )) : null}

  {options.showCharts || options.showBandwidth ? (
    <SimpleGrid cols={{ base: 1, md: options.showCharts ? 2 : 1 }} spacing="xs">
      {options.showCharts ? (
      <Paper withBorder p="xs" radius="md">
        <Text size="xs" c="dimmed" mb={4}>CPU %</Text>
        {status.resources?.loading && !data.resources ? <Skeleton height={options.chartHeight} radius="md" /> : status.resources?.ok === false ? <Alert color="red" title="Resources unavailable">{status.resources.error ?? status.resources.statusText}</Alert> : (data.resources?.MediaContainer?.StatisticsResources ?? []).length === 0 ? <Text size="sm" c="dimmed">No resource samples reported.</Text> : (
          <AreaChart
            h={options.chartHeight}
            dataKey="time"
            withDots={false}
            withLegend
            yAxisProps={{ domain: [0, 100] }}
            data={(data.resources.MediaContainer.StatisticsResources ?? []).sort((a, b) => a.at - b.at).map((r) => ({ time: Date.toLocaleTimeString(r.at * 1000, "en-US"), Plex: r.processCpuUtilization ?? 0, Host: r.hostCpuUtilization ?? 0 }))}
            series={[{ name: "Plex", color: "yellow.6" }, { name: "Host", color: "gray.6" }]}
          />
        )}
      </Paper>
      ) : null}
      {options.showCharts ? (
      <Paper withBorder p="xs" radius="md">
        <Text size="xs" c="dimmed" mb={4}>Memory %</Text>
        {status.resources?.loading && !data.resources ? <Skeleton height={options.chartHeight} radius="md" /> : status.resources?.ok === false ? <Alert color="red" title="Resources unavailable">{status.resources.error ?? status.resources.statusText}</Alert> : (data.resources?.MediaContainer?.StatisticsResources ?? []).length === 0 ? <Text size="sm" c="dimmed">No resource samples reported.</Text> : (
          <AreaChart
            h={options.chartHeight}
            dataKey="time"
            withDots={false}
            withLegend
            yAxisProps={{ domain: [0, 100] }}
            data={(data.resources.MediaContainer.StatisticsResources ?? []).sort((a, b) => a.at - b.at).map((r) => ({ time: Date.toLocaleTimeString(r.at * 1000, "en-US"), Plex: r.processMemoryUtilization ?? 0, Host: r.hostMemoryUtilization ?? 0 }))}
            series={[{ name: "Plex", color: "yellow.6" }, { name: "Host", color: "gray.6" }]}
          />
        )}
      </Paper>
      ) : null}
      {options.showBandwidth ? (
        <Paper withBorder p="xs" radius="md" style={{ gridColumn: "1 / -1" }}>
          <Text size="xs" c="dimmed" mb={4}>Server bandwidth (Mbps)</Text>
          {status.bandwidth?.loading && !data.bandwidth ? <Skeleton height={options.chartHeight} radius="md" /> : status.bandwidth?.ok === false ? <Alert color="red" title="Bandwidth unavailable">{status.bandwidth.error ?? status.bandwidth.statusText}</Alert> : (data.bandwidth?.MediaContainer?.StatisticsBandwidth ?? []).length === 0 ? <Text size="sm" c="dimmed">No bandwidth samples reported.</Text> : (
            [Object.values((data.bandwidth.MediaContainer.StatisticsBandwidth ?? []).reduce((acc, b) => ({ ...acc, [String(b.at)]: { at: b.at, lan: (acc[String(b.at)]?.lan ?? 0) + (b.lan ? Number(b.bytes) || 0 : 0), wan: (acc[String(b.at)]?.wan ?? 0) + (b.lan ? 0 : Number(b.bytes) || 0) } }), {})).sort((a, b) => a.at - b.at)].map((rows) => (
              <AreaChart
                key="bw"
                h={options.chartHeight}
                dataKey="time"
                withDots={false}
                withLegend
                type="stacked"
                data={rows.map((r) => ({ time: Date.toLocaleTimeString(r.at * 1000, "en-US"), LAN: Math.round((r.lan * 8) / (rows.length > 1 ? Math.max(1, (rows[rows.length - 1].at - rows[0].at) / (rows.length - 1)) : 6) / 10000) / 100, WAN: Math.round((r.wan * 8) / (rows.length > 1 ? Math.max(1, (rows[rows.length - 1].at - rows[0].at) / (rows.length - 1)) : 6) / 10000) / 100 }))}
                series={[{ name: "LAN", color: "blue.6" }, { name: "WAN", color: "teal.6" }]}
              />
            ))
          )}
        </Paper>
      ) : null}
    </SimpleGrid>
  ) : null}

  {options.showNowPlaying ? <Text size="xs" c="dimmed" fw={600}>NOW PLAYING</Text> : null}
  {!options.showNowPlaying ? null : status.sessions?.loading && !data.sessions ? (
    <Stack gap="xs"><Skeleton height={56} radius="md" /><Skeleton height={56} radius="md" /></Stack>
  ) : status.sessions?.ok === false ? (
    <Alert color="red" title="Plex is unavailable">{status.sessions.error ?? status.sessions.statusText}</Alert>
  ) : (data.sessions?.MediaContainer?.Metadata ?? []).length === 0 ? (
    <Text size="sm" c="dimmed">Nothing is playing right now.</Text>
  ) : (
    <ScrollArea.Autosize mah={options.sessionListHeight} type="auto">
      <Stack gap="xs">
        {data.sessions.MediaContainer.Metadata.map((s) => (
          <Paper key={s.sessionKey ?? s.Session?.id ?? s.ratingKey} withBorder p="xs" radius="md">
            <Stack gap={4}>
              <Group justify="space-between" wrap="nowrap" gap="xs">
                <Stack gap={0} style={{ minWidth: 0 }}>
                  <Text size="sm" fw={600} lineClamp={1}>
                    {s.type === "episode" ? (s.grandparentTitle ?? "") + " · S" + (s.parentIndex ?? "?") + "E" + (s.index ?? "?") + " · " + (s.title ?? "") : s.type === "track" ? (s.grandparentTitle ?? "") + " — " + (s.title ?? "") : (s.title ?? "Unknown") + (s.year ? " (" + s.year + ")" : "")}
                  </Text>
                  <Text size="xs" c="dimmed" lineClamp={1}>
                    {(s.User?.title ?? "Unknown user") + " · " + (s.Player?.title ?? s.Player?.product ?? "Unknown player") + (s.Player?.state ? " · " + s.Player.state : "")}
                  </Text>
                </Stack>
                <Group gap={4} wrap="nowrap">
                  <Badge size="xs" variant="light" color={s.TranscodeSession?.videoDecision === "transcode" ? "orange" : s.TranscodeSession ? "blue" : "green"}>
                    {s.TranscodeSession?.videoDecision === "transcode" ? "Transcode" : s.TranscodeSession ? (s.TranscodeSession.videoDecision === "copy" ? "Direct stream" : "Transcode audio") : "Direct play"}
                  </Badge>
                  <Badge size="xs" variant="outline" color={s.Session?.location === "lan" ? "gray" : "teal"}>
                    {s.Session?.location === "lan" ? "LAN" : "WAN"}
                  </Badge>
                </Group>
              </Group>
              <Progress size="sm" color={s.Player?.state === "paused" ? "gray" : "yellow"} value={Number(s.duration) > 0 ? Math.min(100, (Number(s.viewOffset) || 0) / Number(s.duration) * 100) : 0} />
              <Group justify="space-between" gap="xs">
                <Text size="xs" c="dimmed">
                  {(s.Media?.[0]?.videoResolution ? s.Media[0].videoResolution.toUpperCase() + " · " : "") + (Number(s.Session?.bandwidth) > 0 ? (Number(s.Session.bandwidth) / 1000).toFixed(1) + " Mbps" : "bandwidth —")}
                </Text>
                <Text size="xs" c="dimmed">
                  {s.TranscodeSession?.speed != null && isFinite(s.TranscodeSession.speed) ? "speed " + Number(s.TranscodeSession.speed).toFixed(1) + "x" + (s.TranscodeSession.throttled ? " (throttled)" : "") : ""}
                </Text>
              </Group>
            </Stack>
          </Paper>
        ))}
      </Stack>
    </ScrollArea.Autosize>
  )}
</Stack>
