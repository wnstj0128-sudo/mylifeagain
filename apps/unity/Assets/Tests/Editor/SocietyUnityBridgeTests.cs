using NUnit.Framework;

namespace SecondLife.UnityClient.Tests
{
    public sealed class SocietyUnityBridgeTests
    {
        [Test]
        public void SocietySnapshot_ValidatesAndProjectsServerMetrics()
        {
            SocietySnapshotDto snapshot = ValidSnapshot();
            Assert.That(UnityApiSemanticValidator.ValidateSocietySnapshot(snapshot, out string error), Is.True, error);

            LifeState state = new LifeState();
            state.ApplySocietySnapshot(snapshot);

            Assert.That(state.SocietyConnected, Is.True);
            Assert.That(state.SocietyTick, Is.EqualTo(12));
            Assert.That(state.SocietyUnemploymentPercent, Is.EqualTo(18));
            Assert.That(state.SocietyAverageRent, Is.EqualTo(1450));
            Assert.That(state.SocietySocialFund, Is.EqualTo(60200));
            Assert.That(state.SocietyExchangeIndex, Is.EqualTo(110));
            Assert.That(state.SocietyTopLifeRankScore, Is.EqualTo(7410));
            Assert.That(state.SocietyHeadline, Is.EqualTo("고용 회복"));
        }

        [Test]
        public void SocietySnapshot_RejectsOutOfRangeMetrics()
        {
            SocietySnapshotDto snapshot = ValidSnapshot();
            snapshot.metrics.unemploymentRate = 1.2f;
            Assert.That(UnityApiSemanticValidator.ValidateSocietySnapshot(snapshot, out _), Is.False);
        }

        [Test]
        public void NewGameReset_RemovesStaleSocietyProjection()
        {
            LifeState state = new LifeState();
            state.ApplySocietySnapshot(ValidSnapshot());

            state.ResetOfflineSeed();

            Assert.That(state.SocietyConnected, Is.False);
            Assert.That(state.SocietyTick, Is.Zero);
            Assert.That(state.SocietyHeadline, Is.Empty);
        }

        private static SocietySnapshotDto ValidSnapshot()
        {
            return new SocietySnapshotDto
            {
                seed = 2026,
                tick = 12,
                timerActive = true,
                metrics = new SocietyMetricsDto
                {
                    unemploymentRate = 0.18f,
                    averageRent = 1450,
                    productionUnits = 28,
                    consumptionAmount = 9200
                },
                government = new SocietyGovernmentDto { id = "city", socialFund = 60200 },
                stock = new SocietyStockDto
                {
                    listings = new[]
                    {
                        new SocietyStockListingDto { id = "one", symbol = "ONE", price = 100 },
                        new SocietyStockListingDto { id = "two", symbol = "TWO", price = 120 }
                    }
                },
                ranking = new[] { new SocietyRankingDto { personId = "npc-one", rank = 1, lifeRankScore = 7410 } },
                news = new[] { new SocietyNewsDto { id = "news", tick = 12, headline = "고용 회복", body = "채용과 소비가 함께 증가했습니다." } }
            };
        }
    }
}
